// src/features/designs/components/GlbViewer.web.tsx
// Visor 3D interactivo para archivos .glb usando Three.js + OrbitControls (rotar, ampliar, mover, reset).
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { API_BASE_URL } from '@/services/api-config';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface GlbViewerProps {
  uri: string;
  requiresAuth?: boolean;
  interactive?: boolean;
  showControls?: boolean;
  testID?: string;
}

function resolveFileUrl(uri: string): string {
  if (/^(https?:|blob:|data:)/i.test(uri)) return uri;
  const base = API_BASE_URL.replace(/\/+$/, '');
  const path = uri.startsWith('/') ? uri : `/${uri}`;
  return `${base}${path}`;
}

export function GlbViewer({
  uri,
  requiresAuth = false,
  interactive = true,
  showControls = true,
  testID = 'glb-viewer',
}: GlbViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const initialCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(3, 2.2, 3));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(!interactive);

  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    setLoading(true);
    setError(null);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0F172A');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 500);
    camera.position.set(3, 2.2, 3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#334155', 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.4);
    keyLight.position.set(5, 10, 7);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#E2E8F0', 0.65);
    fillLight.position.set(-6, 4, -6);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(10, 20, '#334155', '#1E293B');
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enableRotate = interactive;
    controls.enableZoom = interactive;
    controls.enablePan = interactive;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.4;
    controls.minDistance = 0.3;
    controls.maxDistance = 120;
    controlsRef.current = controls;

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    const animate = () => {
      if (disposed) return;
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const loadModel = async () => {
      try {
        const headers: Record<string, string> = {};
        if (requiresAuth && accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }
        const res = await fetch(resolveFileUrl(uri), { headers });
        if (!res.ok) {
          throw new Error(`Error al descargar el modelo (${res.status})`);
        }
        const buffer = await res.arrayBuffer();
        if (disposed) return;

        const loader = new GLTFLoader();
        loader.parse(
          buffer,
          '',
          (gltf) => {
            if (disposed) return;
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.4 / maxDim;
            model.scale.setScalar(scale);
            model.position.set(
              -center.x * scale,
              -box.min.y * scale,
              -center.z * scale
            );
            scene.add(model);

            const scaledCenterY = ((box.max.y - box.min.y) * scale) / 2;
            controls.target.set(0, scaledCenterY, 0);
            const camPos = new THREE.Vector3(2.8, scaledCenterY + 1.6, 2.8);
            camera.position.copy(camPos);
            initialCamPosRef.current.copy(camPos);
            controls.update();
            setLoading(false);
          },
          () => {
            if (!disposed) {
              setError('No pudimos interpretar este archivo .glb.');
              setLoading(false);
            }
          }
        );
      } catch (err) {
        if (!disposed) {
          setError(err instanceof Error ? err.message : 'No pudimos cargar el render 3D.');
          setLoading(false);
        }
      }
    };

    void loadModel();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      controls.dispose();
      renderer.dispose();
      if (container) container.innerHTML = '';
    };
  }, [uri, requiresAuth, accessToken, interactive]);

  const handleZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const offset = cam.position.clone().sub(ctrl.target);
    offset.multiplyScalar(factor);
    if (offset.length() >= ctrl.minDistance && offset.length() <= ctrl.maxDistance) {
      cam.position.copy(ctrl.target).add(offset);
      ctrl.update();
    }
  };

  const handleReset = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.copy(initialCamPosRef.current);
    ctrl.update();
  };

  return (
    <View style={styles.root} testID={testID}>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          cursor: interactive ? 'grab' : 'pointer',
        }}
      />

      {loading && (
        <View style={styles.overlayState} pointerEvents="none">
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Cargando modelo 3D...</Text>
        </View>
      )}

      {error && (
        <View style={styles.overlayState}>
          <Ionicons name="cube-outline" size={28} color={Colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {showControls && !loading && !error && (
        <View style={styles.controlsBar}>
          <TouchableOpacity
            onPress={() => handleZoom(0.78)}
            style={styles.ctrlBtn}
            accessibilityLabel="Ampliar"
            testID={`${testID}-zoom-in`}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleZoom(1.28)}
            style={styles.ctrlBtn}
            accessibilityLabel="Alejar"
            testID={`${testID}-zoom-out`}
          >
            <Ionicons name="remove" size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setAutoRotate((v) => !v)}
            style={[styles.ctrlBtn, autoRotate && styles.ctrlBtnActive]}
            accessibilityLabel="Auto-rotar"
            testID={`${testID}-autorotate`}
          >
            <Ionicons name={autoRotate ? 'pause' : 'sync'} size={16} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleReset}
            style={styles.ctrlBtn}
            accessibilityLabel="Restablecer vista"
            testID={`${testID}-reset`}
          >
            <Ionicons name="refresh" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
  },
  overlayState: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    gap: Spacing.xs,
    padding: Spacing.md,
  },
  stateText: {
    ...Typography.caption,
    color: '#E2E8F0',
  },
  errorText: {
    ...Typography.caption,
    color: '#FCA5A5',
    textAlign: 'center',
  },
  controlsBar: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    gap: Spacing.xs,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: Radii.full,
    padding: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  ctrlBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  ctrlBtnActive: {
    backgroundColor: Colors.primary,
  },
});
