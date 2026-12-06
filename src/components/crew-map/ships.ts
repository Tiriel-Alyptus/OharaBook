/**
 * Coques 3D du Vogue Merry et du Thousand Sunny : chargement des modèles glTF allégés (`public/models`),
 * mise à l'échelle et orientation communes (proue vers +x, ligne de flottaison à y = 0), libération des ressources.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { ShipId } from "@/data/crew-map";

interface HullSpec {
  url: string;
  /** Longueur de la coque sur la carte, en unités du monde. */
  length: number;
  /** Rotation autour de Y qui tourne la proue du modèle vers +x, comme partout sur la carte. */
  yaw: number;
  /** Part de la hauteur du modèle plongée sous la ligne de flottaison. */
  draft: number;
}

/** Les navires qui ont un modèle 3D ; la barque du début est dessinée à la main (voir WorldView). */
export const HULLS: Partial<Record<ShipId, HullSpec>> = {
  merry: { url: "/models/vogue-merry.glb", length: 8.8, yaw: Math.PI, draft: 0.15 },
  sunny: { url: "/models/thousand-sunny.glb", length: 10, yaw: Math.PI / 2, draft: 0.22 },
};

export const hasHull = (id: ShipId) => HULLS[id] !== undefined;

/** Charge un modèle et le range dans un groupe prêt à poser sur l'eau : centré, à l'échelle de la carte, proue vers +x. */
export async function loadHullModel(id: ShipId): Promise<THREE.Group> {
  const spec = HULLS[id];
  if (!spec) throw new Error(`Aucun modèle 3D pour « ${id} »`);
  const gltf = await new GLTFLoader().loadAsync(spec.url);

  // Les textures des coques sont des bois sombres, qui s'éteignent à côté des îles aux couleurs franches : on rend
  // la coque mate, on relève sa teinte, et sa propre texture l'éclaire pour qu'elle reste lisible même à l'ombre.
  gltf.scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const standard = material as THREE.MeshStandardMaterial;
      if (!standard.isMeshStandardMaterial) continue;
      standard.metalness = 0;
      standard.roughness = Math.max(standard.roughness, 0.8);
      standard.emissive.copy(standard.map ? new THREE.Color("#ffffff") : standard.color);
      standard.emissiveMap = standard.map;
      standard.emissiveIntensity = 0.6;
      standard.color.multiplyScalar(1.3);
    }
  });

  const turned = new THREE.Group();
  turned.rotation.y = spec.yaw;
  turned.add(gltf.scene);
  const hull = new THREE.Group();
  hull.name = `hull-${id}`;
  hull.add(turned);
  hull.updateMatrixWorld(true);

  // Les modèles ont chacun leur unité et leur origine : on mesure la boîte englobante, puis on recentre,
  // on abaisse la ligne de flottaison à y = 0 et on ramène la longueur à celle voulue sur la carte.
  const box = new THREE.Box3().setFromObject(hull);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  turned.position.set(-center.x, -(box.min.y + spec.draft * size.y), -center.z);
  hull.scale.setScalar(spec.length / size.x);
  return hull;
}

/** Libère géométries, matériaux et textures d'une coque. */
export function disposeHull(hull: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  hull.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
      material.dispose();
    }
  });
  for (const texture of textures) texture.dispose();
}
