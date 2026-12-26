import {
  BENCHES,
  GRAPH_NODES,
  LOTS,
  POIS,
  findPath,
  heightAt,
  nearestNode,
} from '../world/layout.js';

const claimedBenches = new Set();

export function claimBench(idx) {
  if (claimedBenches.has(idx)) return false;
  claimedBenches.add(idx);
  return true;
}

export function releaseBench(idx) {
  claimedBenches.delete(idx);
}

export function pickWeightedBehavior(weights, allowHome = true, hasNeighbors = false) {
  const entries = Object.entries(weights).filter(([k, w]) => {
    if (w <= 0) return false;
    if (k === 'home' && !allowHome) return false;
    if ((k === 'visit' || k === 'chat') && !hasNeighbors) return false;
    return true;
  });
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [k, w] of entries) {
    r -= w;
    if (r <= 0) return k;
  }
  return 'stroll';
}

export function startBehavior(type, ctx) {
  const { holder, walker, critter, def, doors, buildings, others = [], onChatBubble, onDone } = ctx;
  const startNode = nearestNode(holder.position.x, holder.position.z);

  const walkToNode = (nodeId, cb) => {
    const path = findPath(startNode, nodeId);
    walker.setPath(path, cb);
  };

  if (type === 'idle') {
    walker.stop();
    const wait = 2.5 + Math.random() * 3.0;
    return { timer: wait, cancel() {} };
  }

  if (type === 'stroll') {
    const keys = Object.keys(GRAPH_NODES);
    const target = keys[Math.floor(Math.random() * keys.length)];
    walkToNode(target, () => onDone(1.5 + Math.random() * 2.0));
    return { timer: null, cancel() {} };
  }

  if (['plaza', 'beach', 'dock', 'field', 'lighthouse'].includes(type)) {
    const list = POIS[type] || POIS.plaza;
    const target = list[Math.floor(Math.random() * list.length)];
    walkToNode(target, () => onDone(3.0 + Math.random() * 3.0));
    return { timer: null, cancel() {} };
  }

  if (type === 'bench' || type === 'nap') {
    const available = POIS.benches.filter((b) => !claimedBenches.has(b.benchIndex));
    if (available.length === 0) {
      return startBehavior('stroll', ctx);
    }
    const pick = available[Math.floor(Math.random() * available.length)];
    claimBench(pick.benchIndex);
    const bench = BENCHES[pick.benchIndex];
    const frontX = bench.x + Math.sin(bench.rotY) * 0.55;
    const frontZ = bench.z + Math.cos(bench.rotY) * 0.55;
    let cancelled = false;

    walkToNode(pick.standNode, () => {
      if (cancelled) return;
      walker.setPath([[frontX, frontZ]], () => {
        if (cancelled) return;
        holder.rotation.y = bench.rotY;
        critter.sitting = true;
        critter.napping = type === 'nap';
        holder.position.x = bench.x + Math.sin(bench.rotY) * 0.04;
        holder.position.z = bench.z + Math.cos(bench.rotY) * 0.04;
        walker.setManualY(heightAt(bench.x, bench.z) + 0.47);

        setTimeout(() => {
          if (cancelled) return;
          critter.sitting = false;
          critter.napping = false;
          walker.setManualY(null);
          holder.position.x = frontX;
          holder.position.z = frontZ;
          walker.setPath([GRAPH_NODES[pick.standNode]], () => {
            releaseBench(pick.benchIndex);
            onDone(0.5);
          });
        }, (type === 'nap' ? 6.5 : 5.0) * 1000);
      });
    });

    return {
      timer: null,
      cancel() {
        cancelled = true;
        critter.sitting = false;
        critter.napping = false;
        walker.setManualY(null);
        releaseBench(pick.benchIndex);
      },
    };
  }

  if (type === 'home') {
    const lot = LOTS[def.lotId];
    const entry = buildings.findByLotId(def.lotId);
    const frontNode = `lot${def.lotId}_front`;
    let cancelled = false;

    walkToNode(frontNode, () => {
      if (cancelled) return;
      if (!entry || entry.def.status === 'building') {
        walker.faceToward(lot.x, lot.z, 1);
        onDone(3.5);
        return;
      }

      doors.open(def.lotId);
      const baseH = heightAt(lot.x, lot.z);
      const doorEntryX = lot.x + Math.sin(lot.rotY) * 1.45;
      const doorEntryZ = lot.z + Math.cos(lot.rotY) * 1.45;

      setTimeout(() => {
        if (cancelled) return;
        walker.setManualY(baseH + 0.16);
        walker.setPath(
          [
            [doorEntryX, doorEntryZ],
            [lot.x, lot.z],
          ],
          () => {
            if (cancelled) return;
            holder.visible = false;
            doors.close(def.lotId);

            setTimeout(() => {
              if (cancelled) return;
              doors.open(def.lotId);
              holder.visible = true;
              walker.setPath(
                [[doorEntryX, doorEntryZ]],
                () => {
                  if (cancelled) return;
                  walker.setManualY(null);
                  walker.setPath(
                    [lot.front],
                    () => {
                      doors.close(def.lotId);
                      onDone(1.0);
                    },
                    { ignoreObstacles: true }
                  );
                },
                { ignoreObstacles: true }
              );
            }, 4500);
          },
          { ignoreObstacles: true }
        );
      }, 350);
    });

    return {
      timer: null,
      cancel() {
        cancelled = true;
        holder.visible = true;
        walker.setManualY(null);
        doors.close(def.lotId);
      },
    };
  }

  if (type === 'visit' && others.length > 0) {
    const partner = others[Math.floor(Math.random() * others.length)];
    const targetLot = LOTS[partner.def.lotId];
    if (!targetLot) return startBehavior('stroll', ctx);
    walkToNode(`lot${partner.def.lotId}_front`, () => {
      walker.faceToward(targetLot.x, targetLot.z, 1);
      onDone(3.2);
    });
    return { timer: null, cancel() {} };
  }

  if (type === 'chat' && others.length > 0) {
    const freeOthers = others.filter((o) => o.isAvailableForChat());
    if (freeOthers.length === 0) return startBehavior('stroll', ctx);
    const partner = freeOthers[Math.floor(Math.random() * freeOthers.length)];
    let cancelled = false;
    let chatTimer1 = null;
    let chatTimer2 = null;

    const partnerNode = nearestNode(partner.holder.position.x, partner.holder.position.z);
    walkToNode(partnerNode, () => {
      if (cancelled || !partner.isAvailableForChat()) {
        onDone(0.5);
        return;
      }
      partner.beginChatWith(holder);
      walker.faceToward(partner.holder.position.x, partner.holder.position.z, 1);

      const line1 = def.chatLines[Math.floor(Math.random() * def.chatLines.length)];
      onChatBubble?.(holder, def.height, line1);

      chatTimer1 = setTimeout(() => {
        if (cancelled) return;
        const pLines = partner.def.chatLines;
        const line2 = pLines[Math.floor(Math.random() * pLines.length)];
        onChatBubble?.(partner.holder, partner.def.height, line2);

        chatTimer2 = setTimeout(() => {
          if (cancelled) return;
          partner.endChat();
          onDone(0.8);
        }, 3200);
      }, 3000);
    });

    return {
      timer: null,
      cancel() {
        cancelled = true;
        clearTimeout(chatTimer1);
        clearTimeout(chatTimer2);
        partner.endChat();
      },
    };
  }

  return startBehavior('stroll', ctx);
}
