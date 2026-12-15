import type { Family, Relation } from "./types/index.ts";
import { matchesMarriage, type MarriageScope } from "./relations.ts";

interface FamilyNode {
  family: Family;
  neighbors: Map<string, Relation[]>;
}

export type FamilyGraph = Map<string, FamilyNode>;

/** Keep every matching record for inspection, but count each pair only once. */
export function buildFamilyGraph(
  families: Family[],
  relations: Relation[],
  scope: MarriageScope,
  includeBlood: boolean,
): FamilyGraph {
  const graph: FamilyGraph = new Map();
  for (const family of families) {
    graph.set(family.id, { family, neighbors: new Map() });
  }
  for (const record of relations) {
    const { fam_from: a, fam_to: b } = record;
    if (!a || !b || a === b) continue;
    const left = graph.get(a);
    const right = graph.get(b);
    if (!left || !right) continue;
    if (record.type === "BLOOD") {
      if (!includeBlood || !record.is_inter_family || record.status !== "VERIFIED") continue;
    } else if (!matchesMarriage(record, scope)) continue;

    const pair = left.neighbors.get(b) ?? [];
    pair.push(record);
    left.neighbors.set(b, pair);
    right.neighbors.set(a, pair);
  }
  return graph;
}

export function shortestPath(graph: FamilyGraph, start: string, end: string): string[] | null {
  if (!graph.has(start) || !graph.has(end)) return null;
  const previous = new Map<string, string>([[start, start]]);
  const queue = [start];
  for (const vertex of queue) {
    if (vertex === end) {
      const path = [end];
      while (path[0] !== start) path.unshift(previous.get(path[0])!);
      return path;
    }
    for (const neighbor of graph.get(vertex)!.neighbors.keys()) {
      if (previous.has(neighbor)) continue;
      previous.set(neighbor, vertex);
      queue.push(neighbor);
    }
  }
  return null;
}

// Unweighted Brandes algorithm. Each BFS also gives the distances for closeness.
export function centrality(graph: FamilyGraph) {
  const size = graph.size;
  const scores = new Map(Array.from(graph, ([id, { family, neighbors }]) => [id, {
    family,
    degree: size > 1 ? neighbors.size / (size - 1) : 0,
    closeness: 0,
    betweenness: 0,
  }]));

  for (const origin of graph.keys()) {
    const queue = [origin];
    const distance = new Map([[origin, 0]]);
    const paths = new Map([[origin, 1]]);
    const predecessors = new Map<string, string[]>();
    let totalDistance = 0;

    for (const vertex of queue) {
      const nextDistance = distance.get(vertex)! + 1;
      for (const neighbor of graph.get(vertex)!.neighbors.keys()) {
        if (!distance.has(neighbor)) {
          queue.push(neighbor);
          distance.set(neighbor, nextDistance);
          totalDistance += nextDistance;
          predecessors.set(neighbor, []);
          paths.set(neighbor, 0);
        }
        if (distance.get(neighbor) === nextDistance) {
          paths.set(neighbor, paths.get(neighbor)! + paths.get(vertex)!);
          predecessors.get(neighbor)!.push(vertex);
        }
      }
    }

    // Wasserman–Faust correction for disconnected components.
    const reachable = queue.length - 1;
    if (reachable === 0) continue;
    scores.get(origin)!.closeness = (reachable / totalDistance) * (reachable / (size - 1));

    const dependency = new Map<string, number>();
    for (let i = queue.length - 1; i > 0; i--) {
      const vertex = queue[i];
      const value = dependency.get(vertex) ?? 0;
      scores.get(vertex)!.betweenness += value;
      for (const prev of predecessors.get(vertex)!) {
        const share = (paths.get(prev)! / paths.get(vertex)!) * (1 + value);
        dependency.set(prev, (dependency.get(prev) ?? 0) + share);
      }
    }
  }

  // Both directions were visited, so normalize by the number of ordered pairs.
  if (size > 2) {
    for (const score of scores.values()) {
      score.betweenness /= (size - 1) * (size - 2);
    }
  }
  return [...scores.values()];
}
