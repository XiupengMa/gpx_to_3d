interface PrintBedOutlineProps {
  widthMm: number;
  depthMm: number;
  yPosition: number;
}

export function PrintBedOutline({
  widthMm,
  depthMm,
  yPosition,
}: PrintBedOutlineProps) {
  const halfW = widthMm / 2;
  const halfD = depthMm / 2;
  const points: [number, number, number][] = [
    [-halfW, yPosition, -halfD],
    [halfW, yPosition, -halfD],
    [halfW, yPosition, halfD],
    [-halfW, yPosition, halfD],
    [-halfW, yPosition, -halfD],
  ];

  return (
    <>
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(points.flat()), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#1a7fd6" linewidth={2} />
      </line>
      <mesh
        position={[0, yPosition - 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[widthMm, depthMm]} />
        <meshBasicMaterial color="#1a7fd6" transparent opacity={0.05} />
      </mesh>
    </>
  );
}
