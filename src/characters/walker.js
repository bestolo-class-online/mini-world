import { OBSTACLES, groundAt, heightAt } from '../world/layout.js';
import { clamp, lerp } from '../world/kit.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function isSteep(x, z) {
  const gx = groundAt(x + 0.35, z) - groundAt(x - 0.35, z);
  const gz = groundAt(x, z + 0.35) - groundAt(x, z - 0.35);
  return Math.hypot(gx, gz) / 0.7 > 0.35;
}

export function createWalker({ holder, critter, speed = 1.0, getPeers = null }) {
  let waypoints = [];
  let onArrive = null;
  let manualY = null;
  let skipSteer = false;

  function steer(dirX, dirZ, x, z) {
    let sx = dirX;
    let sz = dirZ;
    for (const obs of OBSTACLES) {
      const dx = x - obs.x;
      const dz = z - obs.z;
      const d = Math.hypot(dx, dz);
      const minR = obs.r + 0.38;
      if (d > 0.001 && d < minR) {
        const push = (minR - d) / minR;
        const nx = x + (dx / d) * 0.4;
        const nz = z + (dz / d) * 0.4;
        if (!isSteep(nx, nz)) {
          sx += (dx / d) * push * 1.1;
          sz += (dz / d) * push * 1.1;
        }
      }
    }

    if (getPeers) {
      for (const peer of getPeers()) {
        if (!peer.holder.visible || peer.holder === holder) continue;
        const dx = x - peer.holder.position.x;
        const dz = z - peer.holder.position.z;
        const d = Math.hypot(dx, dz);
        const minR = 0.85;
        if (d > 0.001 && d < minR) {
          const push = (minR - d) / minR;
          const nx = x + (dx / d) * 0.35;
          const nz = z + (dz / d) * 0.35;
          if (!isSteep(nx, nz)) {
            sx += (dx / d) * push * 1.35;
            sz += (dz / d) * push * 1.35;
          }
        }
      }
    }

    const len = Math.hypot(sx, sz) || 1;
    return [sx / len, sz / len];
  }

  function setPath(pts, cb = null, opts = {}) {
    waypoints = pts.map(([x, z]) => [x, z]);
    onArrive = cb;
    skipSteer = Boolean(opts.ignoreObstacles);
  }

  function stop() {
    waypoints = [];
    onArrive = null;
    critter.walking = false;
  }

  function faceToward(tx, tz, dt = 1) {
    const angle = Math.atan2(tx - holder.position.x, tz - holder.position.z);
    holder.rotation.y = lerpAngle(holder.rotation.y, angle, clamp(dt * 10, 0, 1));
  }

  function faceAngle(angle, dt = 1) {
    holder.rotation.y = lerpAngle(holder.rotation.y, angle, clamp(dt * 10, 0, 1));
  }

  function setManualY(y) {
    manualY = y;
    if (y !== null) holder.position.y = y;
  }

  function update(dt) {
    if (waypoints.length === 0) {
      critter.walking = false;
      if (manualY === null) {
        holder.position.y = heightAt(holder.position.x, holder.position.z);
      }
      return;
    }

    const [tx, tz] = waypoints[0];
    const dx = tx - holder.position.x;
    const dz = tz - holder.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.14) {
      holder.position.x = tx;
      holder.position.z = tz;
      waypoints.shift();
      if (waypoints.length === 0) {
        critter.walking = false;
        if (manualY === null) {
          holder.position.y = heightAt(holder.position.x, holder.position.z);
        }
        const cb = onArrive;
        onArrive = null;
        if (cb) cb();
      }
      return;
    }

    critter.walking = true;
    const [sx, sz] = skipSteer
      ? [dx / dist, dz / dist]
      : steer(dx / dist, dz / dist, holder.position.x, holder.position.z);
    const step = Math.min(dist, speed * dt);
    holder.position.x += sx * step;
    holder.position.z += sz * step;

    if (manualY === null) {
      holder.position.y = lerp(
        holder.position.y,
        heightAt(holder.position.x, holder.position.z),
        Math.min(1, dt * 14)
      );
    }

    const targetRot = Math.atan2(sx, sz);
    holder.rotation.y = lerpAngle(holder.rotation.y, targetRot, Math.min(1, dt * 10));
  }

  return {
    setPath,
    stop,
    faceToward,
    faceAngle,
    setManualY,
    update,
    get isMoving() {
      return waypoints.length > 0;
    },
  };
}
