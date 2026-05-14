import { useEffect, useRef, useState } from "react";
import { OBJECT_TYPES } from "../../data/objectTypes";
import "../../styles/AccidentMap.css";

const BASE_WIDTH = 950;
const BASE_HEIGHT = 620;
const TOTAL_TIME = 5;

function interpolateAngle(startAngle = 0, endAngle = 0, progress) {
  let diff = endAngle - startAngle;

  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;

  return startAngle + diff * progress;
}

function getObjectPositionAtTime(object, time) {
  const keyframes = [...(object.keyframes || [])].sort((a, b) => a.time - b.time);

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

function getPathColorClass(type) {
  if (type === "car") return "trail-car";
  if (type === "bus") return "trail-bus";
  if (type === "person") return "trail-person";
  if (type === "motorcycle") return "trail-motorcycle";
  if (type === "bicycle") return "trail-bicycle";
  return "trail-default";
}

function getFullPathPoints(object) {
  return [...(object.keyframes || [])]
    .sort((a, b) => a.time - b.time)
    .map((keyframe) => ({ x: keyframe.x, y: keyframe.y }));
}

function getPlayedPathPoints(object, currentTime) {
  const keyframes = [...(object.keyframes || [])].sort((a, b) => a.time - b.time);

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

function StaticObject({ object, position }) {
  return (
    <div
      className={`accident-object accident-object-static object-${object.type}`}
      style={{
        left: position.x,
        top: position.y,
        transform: `translate(-50%, -50%) rotate(${position.angle || 0}deg)`,
      }}
    >
      {object.type === "car" ? (
        <div className="top-car">
          <div className="car-window front" />
          <div className="car-window rear" />
        </div>
      ) : object.type === "bus" ? (
        <div className="top-bus">
          <div className="bus-window front" />
          <div className="bus-window middle" />
          <div className="bus-window rear" />
        </div>
      ) : (
        OBJECT_TYPES[object.type]?.icon || "●"
      )}
    </div>
  );
}

export default function AccidentMapViewer({ accidentMap, title = "사고 상황 약도" }) {
  const wrapperRef = useRef(null);
  const animationRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [scale, setScale] = useState(1);

  const objects = accidentMap?.objects || [];
  const collisionPoint = accidentMap?.collisionPoint || null;

  useEffect(() => {
    const updateScale = () => {
      if (!wrapperRef.current) return;
      const width = wrapperRef.current.clientWidth;
      setScale(width / BASE_WIDTH);
    };

    updateScale();
    window.addEventListener("resize", updateScale);

    return () => window.removeEventListener("resize", updateScale);
  }, []);

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const play = () => {
    if (isPlaying || objects.length === 0) return;

    setIsPlaying(true);
    setCurrentTime(0);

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

  const reset = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    setIsPlaying(false);
    setCurrentTime(0);
  };

  if (!accidentMap || objects.length === 0) return null;

  return (
    <div className="accident-map-viewer-card">
      <div className="accident-map-viewer-header">
        <strong>{title}</strong>
        <span>{currentTime.toFixed(1)}초 / {TOTAL_TIME}초</span>
      </div>

      <div
        className="accident-map-viewer-wrapper"
        ref={wrapperRef}
        style={{ height: BASE_HEIGHT * scale }}
      >
        <div
          className="accident-map-canvas accident-map-viewer-canvas"
          style={{
            width: BASE_WIDTH,
            height: BASE_HEIGHT,
            maxWidth: "none",
            transform: `scale(${scale})`,
          }}
        >
          <div className="intersection-bg">
            <div className="lane-line horizontal" />
            <div className="lane-line vertical" />
          </div>

          {objects.map((obj) => {
            const points = isPlaying || currentTime > 0
              ? getPlayedPathPoints(obj, currentTime)
              : getFullPathPoints(obj);

            if (points.length < 2) return null;

            return (
              <svg key={`viewer-path-${obj.id}`} className={`path-line play-trail ${getPathColorClass(obj.type)}`}>
                {points.slice(1).map((point, index) => {
                  const prev = points[index];
                  const progress = points.length <= 2 ? 1 : (index + 1) / (points.length - 1);

                  return (
                    <line
                      key={`${obj.id}-${index}`}
                      x1={prev.x}
                      y1={prev.y}
                      x2={point.x}
                      y2={point.y}
                      style={{ opacity: isPlaying || currentTime > 0 ? 0.2 + progress * 0.65 : 0.55 }}
                    />
                  );
                })}
              </svg>
            );
          })}

          {collisionPoint ? (
            <div
              className="collision-marker viewer-collision-marker"
              style={{ left: collisionPoint.x, top: collisionPoint.y }}
            >
              <span className="collision-burst" />
              <span className="collision-label">충돌</span>
            </div>
          ) : null}

          {objects.map((obj) => (
            <StaticObject
              key={obj.id}
              object={obj}
              position={getObjectPositionAtTime(obj, currentTime)}
            />
          ))}
        </div>
      </div>

      <div className="accident-map-viewer-controls">
        <button onClick={play} disabled={isPlaying}>재생</button>
        <button onClick={reset}>처음으로</button>
      </div>
    </div>
  );
}
