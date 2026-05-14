import { useState } from "react";
import AccidentObject from "./AccidentObject";

function interpolateAngle(startAngle = 0, endAngle = 0, progress) {
  let diff = endAngle - startAngle;

  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;

  return startAngle + diff * progress;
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

function getCanvasPoint(event) {
  const canvas = event.currentTarget.getBoundingClientRect();
  const pointer = event.touches?.[0] || event.changedTouches?.[0] || event;

  return {
    x: pointer.clientX - canvas.left,
    y: pointer.clientY - canvas.top,
  };
}

function getPathColorClass(type) {
  if (type === "car") return "trail-car";
  if (type === "bus") return "trail-bus";
  if (type === "person") return "trail-person";
  if (type === "motorcycle") return "trail-motorcycle";
  if (type === "bicycle") return "trail-bicycle";
  return "trail-default";
}


function getFullPathPoints(object) {
  return [...object.keyframes]
    .sort((a, b) => a.time - b.time)
    .map((keyframe) => ({ x: keyframe.x, y: keyframe.y }));
}

function getPlayedPathPoints(object, currentTime) {
  const keyframes = [...object.keyframes].sort((a, b) => a.time - b.time);

  if (keyframes.length === 0 || currentTime <= 0) return [];

  const pastPoints = keyframes
    .filter((keyframe) => keyframe.time <= currentTime)
    .map((keyframe) => ({ x: keyframe.x, y: keyframe.y }));

  const currentPoint = getObjectPositionAtTime(object, currentTime);
  const lastPoint = pastPoints[pastPoints.length - 1];

  if (!lastPoint || lastPoint.x !== currentPoint.x || lastPoint.y !== currentPoint.y) {
    pastPoints.push({ x: currentPoint.x, y: currentPoint.y });
  }

  return pastPoints;
}

export default function AccidentMapCanvas({
  objects,
  selectedObjectId,
  currentTime,
  isDrawingPath,
  draftPath,
  collisionPoint,
  isSettingCollisionPoint,
  isPlaying,
  onSelectObject,
  onMoveObject,
  onRemoveObject,
  onDrawStart,
  onDrawMove,
  onDrawEnd,
  onSetCollisionPoint,
}) {
  const [isOverTrash, setIsOverTrash] = useState(false);

  const handleMouseDown = (event) => {
    if (isSettingCollisionPoint) {
      event.preventDefault();
      onSetCollisionPoint(getCanvasPoint(event));
      return;
    }

    if (!isDrawingPath || !selectedObjectId) return;

    event.preventDefault();
    onDrawStart(getCanvasPoint(event));
  };

  const handleMouseMove = (event) => {
    if (!isDrawingPath || !selectedObjectId) return;

    event.preventDefault();
    onDrawMove(getCanvasPoint(event));
  };

  const handleMouseUp = () => {
    if (!isDrawingPath || !selectedObjectId) return;

    onDrawEnd();
  };

  const handleMouseLeave = () => {
    if (!isDrawingPath || !selectedObjectId) return;

    onDrawEnd();
  };

  const handleTouchStart = (event) => {
    if (isSettingCollisionPoint) {
      event.preventDefault();
      onSetCollisionPoint(getCanvasPoint(event));
      return;
    }

    if (!isDrawingPath || !selectedObjectId) return;

    event.preventDefault();
    onDrawStart(getCanvasPoint(event));
  };

  const handleTouchMove = (event) => {
    if (!isDrawingPath || !selectedObjectId) return;

    event.preventDefault();
    onDrawMove(getCanvasPoint(event));
  };

  const handleTouchEnd = (event) => {
    if (!isDrawingPath || !selectedObjectId) return;

    event.preventDefault();
    onDrawEnd();
  };

  return (
    <div
      className={`accident-map-canvas ${isDrawingPath ? "drawing-mode" : ""} ${
        isSettingCollisionPoint ? "collision-point-mode" : ""
      }`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div className="intersection-bg">
        <div className="lane-line horizontal" />
        <div className="lane-line vertical" />
      </div>

      {objects.map((obj) => {
        const pathPoints = isPlaying || currentTime > 0
          ? getPlayedPathPoints(obj, currentTime)
          : getFullPathPoints(obj);

        if (pathPoints.length < 2) return null;

        return (
          <svg key={`trail-${obj.id}`} className={`path-line play-trail ${getPathColorClass(obj.type)}`}>
            {pathPoints.slice(1).map((point, index) => {
              const prev = pathPoints[index];
              const progress = pathPoints.length <= 2 ? 1 : (index + 1) / (pathPoints.length - 1);

              return (
                <line
                  key={`${obj.id}-${index}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={point.x}
                  y2={point.y}
                  style={{ opacity: isPlaying || currentTime > 0 ? 0.18 + progress * 0.72 : 0.52 }}
                />
              );
            })}
          </svg>
        );
      })}

      {draftPath.length > 1 ? (
        <svg className={`path-line draft-path-line ${selectedObjectId ? getPathColorClass(objects.find((obj) => obj.id === selectedObjectId)?.type) : "trail-default"}`}>
          {draftPath.slice(1).map((point, index) => {
            const prev = draftPath[index];
            const opacity = (index + 1) / draftPath.length;

            return (
              <line
                key={`${point.x}-${point.y}-${index}`}
                x1={prev.x}
                y1={prev.y}
                x2={point.x}
                y2={point.y}
                style={{ opacity }}
              />
            );
          })}
        </svg>
      ) : null}

      {collisionPoint ? (
        <div
          className="collision-marker"
          style={{ left: collisionPoint.x, top: collisionPoint.y }}
        >
          <span className="collision-burst" />
          <span className="collision-label">충돌</span>
        </div>
      ) : null}

      {isSettingCollisionPoint ? (
        <div className="drawing-guide collision-guide">지도에서 충돌 위치를 클릭하세요</div>
      ) : null}

      {objects.map((obj) => {
        const position = getObjectPositionAtTime(obj, currentTime);
        const isSelected = selectedObjectId === obj.id;

        return (
          <AccidentObject
            key={obj.id}
            object={obj}
            position={position}
            isSelected={isSelected}
            onSelectObject={onSelectObject}
            onMoveObject={onMoveObject}
            onRemoveObject={onRemoveObject}
            setIsOverTrash={setIsOverTrash}
          />
        );
      })}

      {isDrawingPath && selectedObjectId ? (
        <div className="drawing-guide">지도 위를 누른 채 차량 이동 경로를 그리세요</div>
      ) : null}

      <div className={`trash-zone ${isOverTrash ? "active" : ""}`}>🗑️</div>
    </div>
  );
}
