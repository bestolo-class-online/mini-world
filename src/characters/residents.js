import * as THREE from 'three';
import { RESIDENTS } from './index.js';
import { createCritter } from './critter.js';
import { createWalker } from './walker.js';
import { pickWeightedBehavior, startBehavior } from './behaviors.js';
import { contactShadow } from '../world/kit.js';
import { LOTS, heightAt } from '../world/layout.js';

export function spawnResidents({ scene, doors, buildings, onChatBubble }) {
  const list = [];
  const hitTargets = [];

  for (const def of RESIDENTS) {
    const critter = createCritter(def);
    const scale = def.height / 1.34;
    critter.root.scale.setScalar(scale);

    const holder = new THREE.Group();
    holder.add(critter.root);

    const shadow = contactShadow(0.36, 0.22);
    holder.add(shadow);

    const lot = LOTS[def.lotId] || LOTS[2];
    const [sx, sz] = lot.front;
    holder.position.set(sx, heightAt(sx, sz), sz);
    holder.rotation.y = lot.rotY;

    holder.traverse((obj) => {
      if (obj.isMesh && obj !== shadow) {
        obj.userData.residentId = def.id;
        hitTargets.push(obj);
      }
    });

    scene.add(holder);

    const walker = createWalker({
      holder,
      critter,
      speed: def.speed,
      getPeers: () => list,
    });
    let paused = false;
    let chattingWith = null;
    let talkTimer = 0;
    let idleTimer = 1.0 + list.length * 0.6;
    let activeBehavior = null;
    let savedPosBeforeDoor = null;

    const scheduleNext = (delay = 0.5) => {
      activeBehavior = null;
      idleTimer = delay;
    };

    const runNext = (isNight = false) => {
      const others = list.filter((r) => r.def.id !== def.id);
      const weights = isNight && def.nightWeights ? def.nightWeights : def.weights;
      const type = pickWeightedBehavior(weights, true, others.length > 0);
      activeBehavior = startBehavior(type, {
        holder,
        walker,
        critter,
        def,
        doors,
        buildings,
        others,
        onChatBubble,
        onDone: scheduleNext,
      });
      if (activeBehavior.timer !== null) {
        idleTimer = activeBehavior.timer;
      }
    };

    list.push({
      def,
      holder,
      critter,
      walker,
      isAvailableForChat() {
        return !paused && !chattingWith && talkTimer <= 0 && !critter.sitting && !critter.napping && holder.visible;
      },
      beginChatWith(otherHolder) {
        if (activeBehavior) {
          activeBehavior.cancel();
          activeBehavior = null;
        }
        walker.stop();
        chattingWith = otherHolder;
        walker.faceToward(otherHolder.position.x, otherHolder.position.z, 1);
      },
      endChat() {
        if (chattingWith) {
          chattingWith = null;
          scheduleNext(0.6);
        }
      },
      get bubbleWorldPos() {
        return new THREE.Vector3(
          holder.position.x,
          heightAt(holder.position.x, holder.position.z) + def.height * 1.08,
          holder.position.z
        );
      },
      onClick(cameraPos) {
        if (activeBehavior) {
          activeBehavior.cancel();
          activeBehavior = null;
        }
        chattingWith = null;
        walker.stop();
        critter.napping = false;
        talkTimer = 3.8;
        walker.faceToward(cameraPos.x, cameraPos.z, 1);
        const line = def.lines[Math.floor(Math.random() * def.lines.length)];
        return line;
      },
      stepAsideForDoor(entry, immediate = false) {
        paused = true;
        const d = holder.position.distanceTo(entry.doorWorld);
        if (d < 2.2) {
          savedPosBeforeDoor = holder.position.clone();
          const side = new THREE.Vector3(-entry.doorDir.z, 0, entry.doorDir.x);
          const target = holder.position.clone().addScaledVector(side, 1.6);
          if (immediate) {
            holder.position.x = target.x;
            holder.position.z = target.z;
            holder.position.y = heightAt(target.x, target.z);
          } else {
            walker.setPath([[target.x, target.z]]);
          }
        }
      },
      resumeAfterDoor() {
        paused = false;
        if (savedPosBeforeDoor) {
          const p = savedPosBeforeDoor;
          savedPosBeforeDoor = null;
          walker.setPath([[p.x, p.z]], () => scheduleNext(0.8));
        }
      },
      update(dt, isNight = false) {
        critter.update(dt);
        if (paused) {
          walker.update(dt);
          return;
        }
        if (chattingWith) {
          walker.faceToward(chattingWith.position.x, chattingWith.position.z, dt);
          return;
        }
        if (talkTimer > 0) {
          talkTimer -= dt;
          if (talkTimer <= 0) {
            scheduleNext(0.4);
          }
          return;
        }
        walker.update(dt);
        if (!walker.isMoving && (!activeBehavior || activeBehavior.timer !== null)) {
          idleTimer -= dt;
          if (idleTimer <= 0) {
            runNext(isNight);
          }
        }
      },
    });
  }

  return {
    list,
    hitTargets,
    findById(id) {
      return list.find((r) => r.def.id === id);
    },
    pauseForDoor(entry, immediate = false) {
      for (const r of list) r.stepAsideForDoor(entry, immediate);
    },
    resumeAfterDoor() {
      for (const r of list) r.resumeAfterDoor();
    },
    update(dt, isNight = false) {
      for (const r of list) r.update(dt, isNight);
    },
  };
}
