import * as T from 'three';
/** Carve a continuous service shaft through the existing tier meshes and roof skin.
 * The original instanced seats and roof sections retain their batching and LOD. */
export function openLiftShaft(...groups: T.Group[]) {
  const touched = new Set<T.Material>();
  for (const g of groups)
    g.traverse((o) => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material) || touched.has(o.material)) return;
      const material: T.Material = o.material;
      touched.add(material);
      const before = material.onBeforeCompile,
        cache = material.customProgramCacheKey();
      material.onBeforeCompile = function (shader, renderer) {
        before.call(this, shader, renderer);
        shader.vertexShader =
          'varying vec3 shaftWorld;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
    vec4 shaftVertex = vec4(transformed,1.);
    #ifdef USE_INSTANCING
      shaftVertex=instanceMatrix*shaftVertex;
    #endif
    shaftWorld=(modelMatrix*shaftVertex).xyz;`,
          );
        shader.fragmentShader =
          'varying vec3 shaftWorld;\n' +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
    if(abs(shaftWorld.x+90.)<1.82 && abs(shaftWorld.z-37.)<1.65 && shaftWorld.y>.86 && shaftWorld.y<65.)discard;`,
          );
      };
      material.customProgramCacheKey = () => cache + '-west-lift';
      material.needsUpdate = true;
    });
}
