import { useRef } from "react";
import { OBJECT_TYPES } from "../../data/objectTypes";

export default function AccidentObject({
  object,
  position,
  isSelected,
  onSelectObject,
  onMoveObject,
  onRemoveObject,
  setIsOverTrash,
}) {
  const draggingRef = useRef(false);
  const offsetRef = useRef({ x: 0, y: 0 });

  const getCanvasRect = () => {
    const canvas = document.querySelector(".accident-map-canvas");

    if (!canvas) return null;

    return canvas.getBoundingClientRect();
  };

  const getPointer = (e) => e.touches?.[0] || e.changedTouches?.[0] || e;

  const startDrag = (e) => {
    e.stopPropagation();
    e.preventDefault();

    const pointer = getPointer(e);
    const canvasRect = getCanvasRect();
    if (!canvasRect) return;

    draggingRef.current = true;
    onSelectObject(object.id);

    offsetRef.current = {
      x: pointer.clientX - canvasRect.left - position.x,
      y: pointer.clientY - canvasRect.top - position.y,
    };
  };

  const moveDrag = (e) => {
    if (!draggingRef.current) return;

    const pointer = getPointer(e);
    const canvasRect = getCanvasRect();
    if (!canvasRect) return;

    const newX = pointer.clientX - canvasRect.left - offsetRef.current.x;
    const newY = pointer.clientY - canvasRect.top - offsetRef.current.y;

    onMoveObject(object.id, newX, newY, position.angle || 0);

    const trash = document.querySelector(".trash-zone");

    if (trash) {
      const rect = trash.getBoundingClientRect();

      const isInside =
        pointer.clientX >= rect.left &&
        pointer.clientX <= rect.right &&
        pointer.clientY >= rect.top &&
        pointer.clientY <= rect.bottom;

      setIsOverTrash(isInside);
    }
  };

  const endDrag = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;

    const pointer = getPointer(e);
    const trash = document.querySelector(".trash-zone");

    if (trash) {
      const rect = trash.getBoundingClientRect();

      const isInside =
        pointer.clientX >= rect.left &&
        pointer.clientX <= rect.right &&
        pointer.clientY >= rect.top &&
        pointer.clientY <= rect.bottom;

      if (isInside) {
        onRemoveObject(object.id);
      }
    }

    setIsOverTrash(false);
  };

  const handleMouseDown = (e) => {
    startDrag(e);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const handleMouseMove = (e) => moveDrag(e);

  const handleMouseUp = (e) => {
    endDrag(e);
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("mouseup", handleMouseUp);
  };

  const handleTouchStart = (e) => {
    startDrag(e);
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("touchcancel", handleTouchEnd);
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    moveDrag(e);
  };

  const handleTouchEnd = (e) => {
    endDrag(e);
    window.removeEventListener("touchmove", handleTouchMove);
    window.removeEventListener("touchend", handleTouchEnd);
    window.removeEventListener("touchcancel", handleTouchEnd);
  };

  return (
    <div
      className={`accident-object object-${object.type} ${isSelected ? "selected" : ""}`}
      style={{
        left: position.x,
        top: position.y,
        transform: `translate(-50%, -50%) rotate(${position.angle || 0}deg)`,
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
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
