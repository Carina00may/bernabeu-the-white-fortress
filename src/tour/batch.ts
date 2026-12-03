import * as T from 'three';
import type { Layout } from './layout';
/** Batch stationary furniture within one visibility zone. Animated fittings and inspectable objects retain their meshes. */
export function batchRooms(layout: Layout, extra: T.Object3D[]) {
  const keep = new Set([...extra, ...layout.actions.flatMap((a) => (a.object ? [a.object] : []))]);
  for (const { g } of layout.areas) {
    g.updateWorldMatrix(true, true);
    const inverse = g.matrixWorld.clone().invert(),
      batches = new Map<string, T.Mesh[]>();
    function visit(o: T.Object3D) {
      if (keep.has(o)) return;
      if (o instanceof T.Mesh && !Array.isArray(o.material) && !o.material.transparent && o.visible) {
        const key = o.geometry.uuid + o.material.uuid;
        const bucket = batches.get(key) || [];
        bucket.push(o);
        batches.set(key, bucket);
      } else for (const child of o.children) visit(child);
    }
    visit(g);
    for (const bucket of batches.values()) {
      if (bucket.length < 3) continue;
      const first = bucket[0],
        mesh = new T.InstancedMesh(first.geometry, first.material, bucket.length);
      bucket.forEach((o, i) => {
        mesh.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
        o.removeFromParent();
      });
      mesh.computeBoundingSphere();
      g.add(mesh);
    }
  }
}
