import { useEffect, useRef } from "react";
import * as THREE from "three";

function makeChalkboardTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 520;
  const context = canvas.getContext("2d");
  context.fillStyle = "#24594e";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(218, 234, 212, .09)";
  context.lineWidth = 2;
  for (let y = 25; y < canvas.height; y += 36) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(canvas.width, y - 8);
    context.stroke();
  }
  context.fillStyle = "rgba(255, 255, 240, .88)";
  context.font = "600 63px Georgia, serif";
  context.fillText("APPRENDRE   ·   GRANDIR   ·   S’ÉPANOUIR", 75, 145);
  context.strokeStyle = "rgba(255, 255, 240, .68)";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(77, 176);
  context.bezierCurveTo(370, 192, 790, 161, 1290, 178);
  context.stroke();
  context.fillStyle = "rgba(255, 255, 240, .82)";
  context.font = "italic 51px Georgia, serif";
  context.fillText("La curiosité ouvre toutes les portes.", 90, 282);
  context.font = "44px Georgia, serif";
  context.fillText("2 + 3 = ?", 95, 407);
  context.fillText("A   B   C", 1020, 405);
  context.strokeStyle = "rgba(255, 255, 240, .7)";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(1190, 296, 47, 0.5, Math.PI * 1.8);
  context.stroke();
  context.beginPath();
  context.moveTo(1146, 293);
  context.lineTo(1235, 293);
  context.moveTo(1190, 250);
  context.lineTo(1190, 342);
  context.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildClassroom(scene) {
  const box = (name, size, position, color, options = {}) => {
    const geometry = new THREE.BoxGeometry(...size);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.84, ...options });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(...position);
    scene.add(mesh);
    return mesh;
  };

  const cylinder = (name, top, bottom, height, position, color, segments = 16) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, height, segments),
      new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
    );
    mesh.name = name;
    mesh.position.set(...position);
    scene.add(mesh);
    return mesh;
  };

  const sphere = (name, radius, position, color, options = {}) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 20, 14),
      new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...options }),
    );
    mesh.name = name;
    mesh.position.set(...position);
    scene.add(mesh);
    return mesh;
  };

  const plane = (name, width, height, position, color, options = {}) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...options }),
    );
    mesh.name = name;
    mesh.position.set(...position);
    scene.add(mesh);
    return mesh;
  };

  scene.add(new THREE.HemisphereLight(0xe6f8f3, 0x84634a, 2.25));
  const sunlight = new THREE.DirectionalLight(0xffebc3, 2.2);
  sunlight.position.set(-7, 11, 7);
  scene.add(sunlight);
  const windowGlow = new THREE.PointLight(0x92d7ce, 5, 24, 1.7);
  windowGlow.position.set(-7, 5, -3.2);
  scene.add(windowGlow);

  // A sunlit room with a continuous timber floor and broad rear wall.
  box("classroom floor", [23, 0.25, 18], [0, -0.2, 0], 0xb78c62);
  for (let index = 0; index < 28; index += 1) {
    const z = -8.5 + index * 0.64;
    box("floorboard seam", [22.9, 0.012, 0.022], [0, -0.067, z], 0x8e684d);
  }
  box("back wall", [23, 9, 0.25], [0, 4.35, -5.65], 0xf0dfc7);
  box("left wall", [0.25, 9, 11.5], [-11.45, 4.35, 0], 0xead9c0);
  box("right wall", [0.25, 9, 11.5], [11.45, 4.35, 0], 0xf1e5d3);

  // Panoramic windows, framed in warm wood, catch the morning light.
  [-8.25, 8.25].forEach((x, index) => {
    box("window frame", [2.65, 3.25, 0.18], [x, 5.15, -5.39], 0xb47b52);
    box("sunlit window", [2.34, 2.94, 0.09], [x, 5.17, -5.26], index ? 0xb8dacf : 0x9fcdc9, {
      emissive: 0x416f68,
      emissiveIntensity: 0.15,
      roughness: 0.3,
    });
    box("window mullion vertical", [0.065, 2.95, 0.08], [x, 5.17, -5.18], 0xf0ddc4);
    box("window mullion horizontal", [2.35, 0.065, 0.08], [x, 5.17, -5.18], 0xf0ddc4);
    box("window sill", [2.9, 0.16, 0.42], [x, 3.5, -5.12], 0xc39168);
  });

  // The focal chalkboard uses a hand-drawn canvas texture.
  box("chalkboard wood frame", [9.25, 3.77, 0.24], [0, 4.45, -5.25], 0x986744);
  box("chalkboard inset", [8.94, 3.49, 0.1], [0, 4.47, -5.08], 0x285c50);
  const chalk = new THREE.Mesh(
    new THREE.PlaneGeometry(8.78, 3.34),
    new THREE.MeshBasicMaterial({ map: makeChalkboardTexture() }),
  );
  chalk.name = "chalk lettering";
  chalk.position.set(0, 4.47, -5.015);
  scene.add(chalk);
  box("chalk ledge", [3.1, 0.11, 0.28], [0, 2.54, -4.99], 0xb9875f);
  box("chalk eraser", [0.42, 0.1, 0.14], [1.8, 2.64, -4.92], 0xe0b784);

  // Teacher's table and a rotating classroom globe.
  box("teacher table top", [3.85, 0.2, 1.3], [0, 1.43, -2.82], 0xc89868);
  [-1.63, 1.63].forEach((x) => {
    [-0.48, 0.48].forEach((z) => box("teacher table leg", [0.14, 1.42, 0.14], [x, 0.69, -2.82 + z], 0x8c6348));
  });
  const globe = new THREE.Group();
  globe.position.set(-1.12, 2.16, -2.84);
  const globeBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.47, 28, 20),
    new THREE.MeshStandardMaterial({ color: 0x7aafa9, roughness: 0.48, metalness: 0.04 }),
  );
  globe.add(globeBall);
  [
    [-0.19, 0.15, 0.31, 0x6d8970],
    [0.12, 0.02, 0.41, 0xd4bc86],
    [0.13, -0.25, 0.3, 0x728b6c],
    [-0.28, -0.14, 0.31, 0xd4bc86],
  ].forEach(([x, y, z, color]) => {
    const continent = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 9),
      new THREE.MeshStandardMaterial({ color, roughness: 0.9 }),
    );
    continent.position.set(x, y, z);
    globe.add(continent);
  });
  const globeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.026, 8, 40),
    new THREE.MeshStandardMaterial({ color: 0xd4aa72, metalness: 0.18, roughness: 0.5 }),
  );
  globeRing.rotation.x = 0.28;
  globe.add(globeRing);
  const globeStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.11, 0.33, 14),
    new THREE.MeshStandardMaterial({ color: 0x956748, roughness: 0.65 }),
  );
  globeStem.position.y = -0.68;
  globe.add(globeStem);
  scene.add(globe);

  // Neatly spaced desks and chairs give the camera a strong sense of depth.
  const deskColors = [0xd0a776, 0xc8a37c, 0xc9ac82, 0xc69d72, 0xd3b28b];
  const chairColors = [0x85aaa0, 0xd58e70, 0x8e9cbe, 0xb28eaa, 0x7fa89c];
  const desks = [
    [-6.0, 2.5], [-2.1, 2.5], [2.1, 2.5], [6.0, 2.5],
    [-4.0, -0.05], [0, -0.05], [4.0, -0.05],
  ];
  desks.forEach(([x, z], index) => {
    const color = deskColors[index % deskColors.length];
    const chair = chairColors[index % chairColors.length];
    box("student desk top", [2.5, 0.18, 1.2], [x, 1.48, z], color);
    [-1.0, 1.0].forEach((dx) => {
      [-0.43, 0.43].forEach((dz) => box("student desk leg", [0.105, 1.43, 0.105], [x + dx, 0.68, z + dz], 0x8e6547));
    });
    box("student chair seat", [1.05, 0.14, 0.92], [x, 0.86, z + 1.22], chair);
    box("student chair back", [1.06, 0.9, 0.13], [x, 1.32, z + 1.64], chair);
    [-0.38, 0.38].forEach((dx) => {
      [-0.28, 0.28].forEach((dz) => box("chair leg", [0.07, 0.79, 0.07], [x + dx, 0.41, z + 1.22 + dz], 0x765a46));
    });

    // Each desktop gets a colored book and a slim pencil for a welcoming lived-in feel.
    const bookX = x + (index % 2 ? 0.46 : -0.5);
    box("colorful textbook", [0.7, 0.11, 0.92], [bookX, 1.63, z - 0.06], [0x71938a, 0xd98668, 0x8c9abe, 0xd4a257][index % 4]);
    box("book pages", [0.64, 0.025, 0.84], [bookX, 1.695, z - 0.06], 0xf4e7d0);
    const pencil = cylinder("pencil", 0.028, 0.028, 0.74, [x + (index % 2 ? -0.5 : 0.5), 1.68, z + 0.25], 0xdca852, 8);
    pencil.rotation.z = Math.PI / 2;
  });

  // Leafy potted plants soften the room edges.
  [[9.15, -2.2], [-9.15, -1.25]].forEach(([x, z], index) => {
    const potY = 0.48;
    const pot = cylinder("terracotta plant pot", 0.36, 0.48, 0.8, [x, potY, z], index ? 0xc18461 : 0xb77b58, 18);
    pot.rotation.z = Math.PI;
    cylinder("plant soil", 0.29, 0.29, 0.04, [x, 0.87, z], 0x574736, 16);
    for (let leaf = 0; leaf < 6; leaf += 1) {
      const angle = (leaf / 6) * Math.PI * 2;
      const sprig = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 1.16, 9),
        new THREE.MeshStandardMaterial({ color: leaf % 2 ? 0x628975 : 0x759d81, roughness: 0.9 }),
      );
      sprig.position.set(x + Math.cos(angle) * 0.27, 1.52 + (leaf % 2) * 0.12, z + Math.sin(angle) * 0.27);
      sprig.rotation.z = Math.cos(angle) * 0.45;
      sprig.rotation.x = Math.sin(angle) * 0.45;
      scene.add(sprig);
    }
  });

  // Quiet motes of light drift across the panorama.
  const particlePositions = [];
  for (let index = 0; index < 42; index += 1) {
    particlePositions.push(
      -9 + Math.random() * 18,
      1.7 + Math.random() * 5.6,
      -4.4 + Math.random() * 8,
    );
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.Float32BufferAttribute(particlePositions, 3));
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({ color: 0xffe3a5, size: 0.075, transparent: true, opacity: 0.74, sizeAttenuation: true }),
  );
  particles.name = "sunlight motes";
  scene.add(particles);

  return { globe, particles };
}

export default function ClassroomScene({ className = "" }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    let frame = 0;
    let scene;
    let resizeObserver;

    try {
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xc7e2da);
      scene.fog = new THREE.Fog(0xc7e2da, 21, 44);

      const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 70);
      camera.position.set(0, 3.65, 15.8);
      camera.lookAt(0, 2.7, -0.8);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      host.appendChild(renderer.domElement);

      const { globe, particles } = buildClassroom(scene);
      const pointer = { x: 0, y: 0 };
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const clock = new THREE.Clock();

      const resize = () => {
        const { width, height } = host.getBoundingClientRect();
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        renderer.render(scene, camera);
      };
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);

      const onPointerMove = (event) => {
        const bounds = host.getBoundingClientRect();
        pointer.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
        pointer.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      };
      host.addEventListener("pointermove", onPointerMove, { passive: true });

      if (!reducedMotion) {
        const animate = () => {
          frame = window.requestAnimationFrame(animate);
          const time = clock.getElapsedTime();
          camera.position.x = Math.sin(time * 0.17) * 0.72 + pointer.x * 0.38;
          camera.position.y = 3.65 + Math.sin(time * 0.23) * 0.075 - pointer.y * 0.17;
          camera.lookAt(pointer.x * 0.32, 2.7 - pointer.y * 0.12, -0.8);
          globe.rotation.y = Math.sin(time * 0.12) * 0.22;
          particles.rotation.y = time * 0.012;
          particles.position.y = Math.sin(time * 0.38) * 0.06;
          renderer.render(scene, camera);
        };
        animate();
      }

      return () => {
        window.cancelAnimationFrame(frame);
        host.removeEventListener("pointermove", onPointerMove);
        resizeObserver?.disconnect();
        scene.traverse((object) => {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.filter(Boolean).forEach((material) => {
            material.map?.dispose();
            material.dispose();
          });
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    } catch {
      renderer?.dispose();
      host.replaceChildren();
      host.classList.add("classroom-scene-fallback");
      return undefined;
    }
  }, []);

  return <div ref={hostRef} className={`classroom-panorama ${className}`} aria-hidden="true" />;
}
