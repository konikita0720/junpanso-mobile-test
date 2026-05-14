import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AccidentMapCanvas from "../components/accidentMap/AccidentMapCanvas";
import ObjectToolbar from "../components/accidentMap/ObjectToolbar";
import "../styles/AccidentMap.css";

const TOTAL_TIME = 5;
const PLAYBACK_STEP = 0.05;

function getDistance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function getPathLength(points) {
  return points.reduce((total, point, index) => {
    if (index === 0) return 0;
    return total + getDistance(points[index - 1], point);
  }, 0);
}

function smoothDrawnPath(points, iterations = 2) {
  if (points.length < 4) return points;

  let smoothed = points.map((point) => ({ ...point }));

  for (let step = 0; step < iterations; step++) {
    smoothed = smoothed.map((point, index) => {
      if (index === 0 || index === smoothed.length - 1) return point;

      const prev = smoothed[index - 1];
      const next = smoothed[index + 1];

      return {
        ...point,
        x: prev.x * 0.25 + point.x * 0.5 + next.x * 0.25,
        y: prev.y * 0.25 + point.y * 0.5 + next.y * 0.25,
      };
    });
  }

  return smoothed;
}

function unwrapAngles(angles) {
  if (angles.length === 0) return angles;

  const unwrapped = [angles[0]];

  for (let i = 1; i < angles.length; i++) {
    let nextAngle = angles[i];
    const prevAngle = unwrapped[i - 1];

    while (nextAngle - prevAngle > 180) nextAngle -= 360;
    while (nextAngle - prevAngle < -180) nextAngle += 360;

    unwrapped.push(nextAngle);
  }

  return unwrapped;
}

function interpolateAngle(startAngle = 0, endAngle = 0, progress) {
  let diff = endAngle - startAngle;

  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;

  return startAngle + diff * progress;
}

function getPointAtDistance(points, targetDistance) {
  if (points.length === 0) return { x: 200, y: 200 };
  if (points.length === 1) return points[0];

  let travelled = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    const sectionLength = getDistance(start, end);

    if (sectionLength === 0) continue;

    if (travelled + sectionLength >= targetDistance) {
      const progress = (targetDistance - travelled) / sectionLength;

      return {
        x: start.x + (end.x - start.x) * progress,
        y: start.y + (end.y - start.y) * progress,
      };
    }

    travelled += sectionLength;
  }

  return points[points.length - 1];
}

function getAngleBetweenPoints(a, b) {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

function normalizePathToFiveSeconds(points) {
  if (points.length === 0) {
    return [
      { time: 0, x: 200, y: 200, angle: 0 },
      { time: TOTAL_TIME, x: 200, y: 200, angle: 0 },
    ];
  }

  const smoothedPoints = smoothDrawnPath(points);

  if (smoothedPoints.length === 1 || getPathLength(smoothedPoints) === 0) {
    const point = smoothedPoints[0];

    return [
      { time: 0, x: point.x, y: point.y, angle: 0 },
      { time: TOTAL_TIME, x: point.x, y: point.y, angle: 0 },
    ];
  }

  const totalLength = getPathLength(smoothedPoints);
  const frameCount = Math.round(TOTAL_TIME / PLAYBACK_STEP);
  const sampledPoints = [];
  const rawAngles = [];

  for (let i = 0; i <= frameCount; i++) {
    const time = Number((i * PLAYBACK_STEP).toFixed(2));
    const currentDistance = (totalLength * time) / TOTAL_TIME;
    const point = getPointAtDistance(smoothedPoints, currentDistance);
    const beforePoint = getPointAtDistance(
      smoothedPoints,
      Math.max(0, currentDistance - 18)
    );
    const afterPoint = getPointAtDistance(
      smoothedPoints,
      Math.min(totalLength, currentDistance + 18)
    );

    sampledPoints.push({ time, x: point.x, y: point.y });
    rawAngles.push(getAngleBetweenPoints(beforePoint, afterPoint));
  }

  const angles = unwrapAngles(rawAngles);

  return sampledPoints.map((point, index) => ({
    ...point,
    angle: angles[index],
  }));
}

function getObjectPositionAtTime(object, time) {
  const keyframes = [...object.keyframes].sort((a, b) => a.time - b.time);

  if (keyframes.length === 0) {
    return { time, x: 200, y: 200, angle: 0 };
  }

  if (time <= keyframes[0].time) return keyframes[0];

  if (time >= keyframes[keyframes.length - 1].time) {
    return keyframes[keyframes.length - 1];
  }

  for (let i = 0; i < keyframes.length - 1; i++) {
    const prev = keyframes[i];
    const next = keyframes[i + 1];

    if (prev.time <= time && time <= next.time) {
      const progress = (time - prev.time) / (next.time - prev.time);

      return {
        time,
        x: prev.x + (next.x - prev.x) * progress,
        y: prev.y + (next.y - prev.y) * progress,
        angle: interpolateAngle(prev.angle || 0, next.angle || 0, progress),
      };
    }
  }

  return keyframes[0];
}

export default function AccidentMapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isUploadMode = searchParams.get("mode") === "upload";

  const [objects, setObjects] = useState([]);
  const [selectedObjectId, setSelectedObjectId] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDrawingPath, setIsDrawingPath] = useState(false);
  const [draftPath, setDraftPath] = useState([]);
  const [collisionPoint, setCollisionPoint] = useState(null);
  const [isSettingCollisionPoint, setIsSettingCollisionPoint] = useState(false);
  const animationRef = useRef(null);
  const drawingStartRef = useRef(null);

  const selectedObject = objects.find((obj) => obj.id === selectedObjectId);

  useEffect(() => {
    if (!isUploadMode) return;

    const savedMap = JSON.parse(localStorage.getItem("accidentMapDraft") || "null");

    if (!savedMap) return;

    setObjects(savedMap.objects || []);
    setCollisionPoint(savedMap.collisionPoint || null);
    setSelectedObjectId(savedMap.objects?.[0]?.id || null);
  }, [isUploadMode]);

  const saveMapAndReturnToUpload = () => {
    if (objects.length === 0) {
      alert("약도에 차량이나 사람을 하나 이상 추가해주세요.");
      return;
    }

    localStorage.setItem(
      "accidentMapDraft",
      JSON.stringify({
        objects,
        collisionPoint,
        savedAt: new Date().toISOString(),
      })
    );

    alert("사고상황 약도를 저장했습니다.");
    navigate("/upload");
  };

  const addObject = (type) => {
    const newObject = {
      id: Date.now().toString(),
      type,
      keyframes: [
        { time: 0, x: 200, y: 200, angle: 0 },
        { time: TOTAL_TIME, x: 200, y: 200, angle: 0 },
      ],
    };

    setObjects((prev) => [...prev, newObject]);
    setSelectedObjectId(newObject.id);
    setCurrentTime(0);
    setDraftPath([]);
    setIsSettingCollisionPoint(false);
    setIsDrawingPath(true);
  };

  const updateObjectKeyframe = (id, x, y, angle = 0) => {
    setObjects((prev) =>
      prev.map((obj) => {
        if (obj.id !== id) return obj;

        const existingIndex = obj.keyframes.findIndex(
          (keyframe) => Math.abs(keyframe.time - currentTime) < 0.05
        );

        const nextKeyframes = obj.keyframes.map((keyframe, index) =>
          index === existingIndex
            ? { ...keyframe, time: Number(currentTime.toFixed(1)), x, y, angle }
            : keyframe
        );

        if (existingIndex === -1) {
          nextKeyframes.push({
            time: Number(currentTime.toFixed(1)),
            x,
            y,
            angle,
          });
        }

        return {
          ...obj,
          keyframes: nextKeyframes.sort((a, b) => a.time - b.time),
        };
      })
    );
  };

  const applyPathToSelectedObject = (points) => {
    if (!selectedObjectId || points.length === 0) return;

    const normalizedKeyframes = normalizePathToFiveSeconds(points);

    setObjects((prev) =>
      prev.map((obj) =>
        obj.id === selectedObjectId
          ? { ...obj, keyframes: normalizedKeyframes }
          : obj
      )
    );

    setCurrentTime(0);
  };

  const startDrawingPath = () => {
    if (!selectedObject || isPlaying) return;

    setIsSettingCollisionPoint(false);
    setIsDrawingPath(true);
    setDraftPath([]);
    setCurrentTime(0);
  };

  const handleDrawStart = (point) => {
    if (!selectedObject || isPlaying || !isDrawingPath) return;

    drawingStartRef.current = performance.now();
    setDraftPath([{ ...point, recordedAt: 0 }]);
  };

  const handleDrawMove = (point) => {
    if (!selectedObject || isPlaying || !isDrawingPath) return;
    if (drawingStartRef.current === null) return;

    const elapsed = (performance.now() - drawingStartRef.current) / 1000;

    setDraftPath((prev) => {
      const lastPoint = prev[prev.length - 1];
      if (lastPoint && getDistance(lastPoint, point) < 4) return prev;

      const nextPath = [...prev, { ...point, recordedAt: elapsed }];

      return nextPath.filter((pathPoint) => elapsed - pathPoint.recordedAt <= TOTAL_TIME);
    });
  };

  const handleDrawEnd = () => {
    if (!selectedObject || isPlaying || !isDrawingPath) return;
    if (drawingStartRef.current === null) return;

    drawingStartRef.current = null;

    setDraftPath((prev) => {
      const cleanedPath = prev.map(({ x, y }) => ({ x, y }));

      if (cleanedPath.length > 1) {
        applyPathToSelectedObject(cleanedPath);
        setIsDrawingPath(false);
      }

      return [];
    });
  };

  const startSettingCollisionPoint = () => {
    if (isPlaying) return;

    setIsDrawingPath(false);
    setDraftPath([]);
    setIsSettingCollisionPoint(true);
  };

  const handleSetCollisionPoint = (point) => {
    if (isPlaying || !isSettingCollisionPoint) return;

    setCollisionPoint(point);
    setIsSettingCollisionPoint(false);
  };

  const clearCollisionPoint = () => {
    setCollisionPoint(null);
    setIsSettingCollisionPoint(false);
  };

  const removeObject = (id) => {
    setObjects((prev) => prev.filter((obj) => obj.id !== id));

    if (selectedObjectId === id) {
      setSelectedObjectId(null);
      setDraftPath([]);
      setIsDrawingPath(false);
      setIsSettingCollisionPoint(false);
    }
  };

  const playTimeline = () => {
    if (isPlaying) return;

    setIsPlaying(true);
    setCurrentTime(0);
    setIsDrawingPath(false);
    setIsSettingCollisionPoint(false);
    setDraftPath([]);

    const startedAt = performance.now();

    const animate = (timestamp) => {
      const elapsedSeconds = (timestamp - startedAt) / 1000;
      const nextTime = Math.min(elapsedSeconds, TOTAL_TIME);

      setCurrentTime(nextTime);

      if (nextTime < TOTAL_TIME) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setIsPlaying(false);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  const stopTimeline = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    setIsPlaying(false);
  };

  return (
    <div className="accident-map-page">
      <h2>사고 상황 약도 만들기</h2>

      <ObjectToolbar onAddObject={addObject} />

      <div className="timeline-panel">
        <div className="timeline-header">
          <strong>현재 시간: {currentTime.toFixed(1)}초</strong>
          <span>전체 {TOTAL_TIME}초</span>
        </div>

        <input
          className="timeline-range"
          type="range"
          min="0"
          max={TOTAL_TIME}
          step="0.1"
          value={currentTime}
          disabled={isPlaying}
          onChange={(e) => setCurrentTime(Number(e.target.value))}
        />
      </div>

      <div className="map-control-buttons">
        <button onClick={playTimeline} disabled={isPlaying || objects.length === 0}>
          {isPlaying ? "재생 중..." : "재생"}
        </button>
        <button onClick={stopTimeline} disabled={!isPlaying}>
          정지
        </button>
        <button onClick={startDrawingPath} disabled={!selectedObject || isPlaying}>
          경로 다시 지정하기
        </button>
        <button onClick={startSettingCollisionPoint} disabled={isPlaying}>
          {collisionPoint ? "충돌지점 다시 찍기" : "충돌지점 찍기"}
        </button>
        <button onClick={clearCollisionPoint} disabled={isPlaying || !collisionPoint}>
          충돌지점 삭제
        </button>
        {isUploadMode ? (
          <>
            <button className="save-map-button" onClick={saveMapAndReturnToUpload} disabled={isPlaying}>
              약도 저장하고 돌아가기
            </button>
            <Link className="map-back-link" to="/upload">
              게시글로 돌아가기
            </Link>
          </>
        ) : null}
      </div>

      <p className="timeline-help">
        사용법: 차량을 선택한 뒤 “경로 다시 지정하기”를 누르고, 지도 위에서 마우스를 누른 채 이동 경로를 그리세요.
        그린 경로는 자동으로 5초짜리 동일 속도 이동으로 변환됩니다. 충돌지점은 “충돌지점 찍기”를 누른 뒤 지도에서 사고 위치를 클릭하면 작게 표시됩니다.
      </p>

      <AccidentMapCanvas
        objects={objects}
        selectedObjectId={selectedObjectId}
        currentTime={currentTime}
        isDrawingPath={isDrawingPath}
        draftPath={draftPath}
        collisionPoint={collisionPoint}
        isSettingCollisionPoint={isSettingCollisionPoint}
        isPlaying={isPlaying}
        onSelectObject={setSelectedObjectId}
        onMoveObject={updateObjectKeyframe}
        onRemoveObject={removeObject}
        onDrawStart={handleDrawStart}
        onDrawMove={handleDrawMove}
        onDrawEnd={handleDrawEnd}
        onSetCollisionPoint={handleSetCollisionPoint}
      />
    </div>
  );
}
