import { lerp } from './kit.js';

export function createDoorManager(onToggle = null) {
  const doors = new Map();

  function register(id, pivot, openAngle = -1.42) {
    doors.set(id, {
      pivot,
      openAngle,
      target: 0,
      current: 0,
    });
  }

  function open(id) {
    const d = doors.get(id);
    if (d && d.target !== d.openAngle) {
      d.target = d.openAngle;
      onToggle?.(id, true, d.pivot);
    }
  }

  function close(id) {
    const d = doors.get(id);
    if (d && d.target !== 0) {
      d.target = 0;
      onToggle?.(id, false, d.pivot);
    }
  }

  function snapOpen(id) {
    const d = doors.get(id);
    if (d) {
      d.target = d.openAngle;
      d.current = d.openAngle;
      d.pivot.rotation.y = d.current;
    }
  }

  function update(dt) {
    const k = Math.min(1, dt * 7.5);
    for (const d of doors.values()) {
      d.current = lerp(d.current, d.target, k);
      d.pivot.rotation.y = d.current;
    }
  }

  return { register, open, close, snapOpen, update };
}
