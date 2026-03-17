import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const SunIndicator = () => {
  const ref = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref.current) {
      ref.current.position.y = 6 + Math.sin(t * 0.4) * 0.2;
    }
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1 + Math.sin(t * 2) * 0.08);
    }
  });

  return (
    <group ref={ref} position={[5, 6, -4]}>
      {/* Sun core */}
      <mesh>
        <sphereGeometry args={[0.25, 32, 32]} />
        <meshStandardMaterial
          color="#FFF4B8"
          emissive="#FFD700"
          emissiveIntensity={3}
        />
      </mesh>
      {/* Outer glow */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.45, 32, 32]} />
        <meshStandardMaterial
          color="#FFE066"
          emissive="#FFAA00"
          emissiveIntensity={1}
          transparent
          opacity={0.2}
        />
      </mesh>
      {/* Light from sun */}
      <pointLight color="#FFE4A0" intensity={2} distance={20} decay={2} />
    </group>
  );
};

export default SunIndicator;
