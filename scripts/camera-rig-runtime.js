/* Runtime builder attached by build-camera-asset.mjs into assets/js/camera-model-data.js */
(function () {
  'use strict';

  function decodeB64(str) {
    const bin = atob(str);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function buildGeometry(T, sub) {
    const posI16 = new Int16Array(decodeB64(sub.p).buffer);
    const normI8 = new Int8Array(decodeB64(sub.n).buffer);
    const uvU16 = new Uint16Array(decodeB64(sub.u).buffer);
    const idxU16 = new Uint16Array(decodeB64(sub.i).buffer);

    const vCount = posI16.length / 3;
    const pos = new Float32Array(vCount * 3);
    const norm = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);

    const bMin = sub.min;
    const bSpan = [
      sub.max[0] - sub.min[0] || 1,
      sub.max[1] - sub.min[1] || 1,
      sub.max[2] - sub.min[2] || 1
    ];

    for (let i = 0; i < vCount; i++) {
      const i3 = i * 3;
      const i2 = i * 2;
      pos[i3]     = bMin[0] + ((posI16[i3]     + 32767) / 65534) * bSpan[0];
      pos[i3 + 1] = bMin[1] + ((posI16[i3 + 1] + 32767) / 65534) * bSpan[1];
      pos[i3 + 2] = bMin[2] + ((posI16[i3 + 2] + 32767) / 65534) * bSpan[2];

      norm[i3]     = normI8[i3]     / 127;
      norm[i3 + 1] = normI8[i3 + 1] / 127;
      norm[i3 + 2] = normI8[i3 + 2] / 127;

      uv[i2]     = uvU16[i2]     / 65535;
      uv[i2 + 1] = uvU16[i2 + 1] / 65535;
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(norm, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(new T.BufferAttribute(idxU16, 1));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }

  function makeBadgeTex(T) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 1024, 256);
    bg.addColorStop(0, '#091022');
    bg.addColorStop(0.5, '#14203B');
    bg.addColorStop(1, '#091022');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#F0D6A4';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.save();
    ctx.shadowColor = 'rgba(240, 214, 164, 0.45)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 108px "Poppins", "Segoe UI", sans-serif';
    ctx.letterSpacing = '8px';
    ctx.fillText('PEY MEDYA', 512, 130);
    ctx.restore();

    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function makeFresnelTex(T) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const bg = ctx.createRadialGradient(256, 128, 10, 256, 128, 252);
    bg.addColorStop(0, '#1d273c');
    bg.addColorStop(0.58, '#131b2c');
    bg.addColorStop(1, '#0d1322');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(180, 205, 255, 0.16)';
    ctx.lineWidth = 1.25;
    for (let x = 16; x < 500; x += 12) {
      ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, 244); ctx.stroke();
    }
    for (let r = 24; r < 260; r += 22) {
      ctx.beginPath();
      ctx.ellipse(256, 128, r, r * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220, 235, 255, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(96, 128);
    ctx.lineTo(416, 128);
    ctx.stroke();
    const t = new T.CanvasTexture(c);
    if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function makeSensorTex(T) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 340;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 340);
    g.addColorStop(0, '#09221a');
    g.addColorStop(0.45, '#124e38');
    g.addColorStop(1, '#182b49');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 340);
    ctx.fillStyle = 'rgba(94, 234, 212, 0.16)';
    for (let x = 0; x < 512; x += 8) ctx.fillRect(x, 0, 2, 340);
    for (let y = 0; y < 340; y += 8) ctx.fillRect(0, y, 512, 2);
    ctx.strokeStyle = '#d9bd82';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 320);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function makeSoftGlowTex(T) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 253, 245, 1)');
    grad.addColorStop(0.28, 'rgba(255, 249, 232, 0.65)');
    grad.addColorStop(0.7, 'rgba(255, 245, 220, 0.14)');
    grad.addColorStop(1, 'rgba(255, 245, 220, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  function makeOpticRingTex(T) {
    const c = document.createElement('canvas');
    c.width = 768; c.height = 768;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e131c';
    ctx.fillRect(0, 0, 768, 768);
    ctx.strokeStyle = '#d9bd82';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(384, 384, 368, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(384, 384, 286, 0, Math.PI * 2); ctx.stroke();

    const text = 'PEY OPTICS · 360° MASTER PRIME · 50mm f/1.2 · NANO AR · PEY MEDYA · ';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const r = 327;
    for (let i = 0; i < text.length; i++) {
      const a = (i / text.length) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(384 + Math.cos(a) * r, 384 + Math.sin(a) * r);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  window.PEY_CREATE_STUDIO_ENV = function (T, renderer) {
    if (!T || !renderer || !T.PMREMGenerator) return null;
    try {
      const pmrem = new T.PMREMGenerator(renderer);
      const envScene = new T.Scene();

      const dome = new T.Mesh(
        new T.SphereGeometry(16, 24, 16),
        new T.MeshBasicMaterial({ color: '#040712', side: T.BackSide })
      );
      envScene.add(dome);

      const addPanel = (w, h, pos, color) => {
        const panel = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color, side: T.DoubleSide })
        );
        panel.position.set(pos[0], pos[1], pos[2]);
        panel.lookAt(0, 0, 0);
        envScene.add(panel);
      };

      addPanel(12, 2.8, [0.5, 7.2, 2.2], '#FFFFFF');
      addPanel(8, 4.8, [-8.2, 1.4, -1.2], '#5888FF');
      addPanel(6.5, 3.6, [8.2, 2.2, -2.8], '#F2D8A8');
      addPanel(5.2, 3.2, [5.2, 3.2, 6.8], '#C6D8FA');

      const floorBounce = new T.Mesh(
        new T.PlaneGeometry(18, 18),
        new T.MeshBasicMaterial({ color: '#1A2852', side: T.DoubleSide })
      );
      floorBounce.position.set(0, -6.5, 0);
      floorBounce.rotation.x = -Math.PI / 2;
      envScene.add(floorBounce);

      const rt = pmrem.fromScene(envScene, 0.035);
      pmrem.dispose && pmrem.dispose();
      return rt.texture;
    } catch (_) {
      return null;
    }
  };

  function gradeBaseColorTexture(T, img, maxAniso) {
    const fallbackTex = new T.CanvasTexture(img);
    fallbackTex.anisotropy = maxAniso;
    if (T.SRGBColorSpace) fallbackTex.colorSpace = T.SRGBColorSpace;
    fallbackTex.needsUpdate = true;

    try {
      const cw = img.naturalWidth || img.width || 1024;
      const ch = img.naturalHeight || img.height || 1024;
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, cw, ch);
      const imgData = ctx.getImageData(0, 0, cw, ch);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum < 150) {
          const t = lum / 150;
          const curved = Math.pow(t, 1.22);
          d[i]     = Math.round(curved * 108);
          d[i + 1] = Math.round(curved * 116);
          d[i + 2] = Math.round(curved * 136);
        } else {
          const hi = Math.min(1, (lum - 150) / 52);
          d[i]     = Math.round(108 + (246 - 108) * hi);
          d[i + 1] = Math.round(116 + (249 - 116) * hi);
          d[i + 2] = Math.round(136 + (255 - 136) * hi);
        }
      }
      ctx.putImageData(imgData, 0, 0);
      const graded = new T.CanvasTexture(c);
      graded.anisotropy = maxAniso;
      if (T.SRGBColorSpace) graded.colorSpace = T.SRGBColorSpace;
      graded.needsUpdate = true;
      return graded;
    } catch (_) {
      return fallbackTex;
    }
  }

  window.PEY_BUILD_CAMERA_RIG = function (T, renderer, onTexturesReady) {
    const asset = window.PEY_CAMERA_ASSET;
    if (!asset || !T) return null;

    const maxAniso = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;

    const pbrMat = new T.MeshPhysicalMaterial({
      color: '#1f2638',
      roughness: 0.40,
      metalness: 0.45,
      clearcoat: 0.28,
      clearcoatRoughness: 0.30,
      envMapIntensity: 1.32
    });

    const lensGlassMat = new T.MeshPhysicalMaterial({
      color: '#09152c',
      roughness: 0.02,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 1.0,
      iridescenceIOR: 1.48,
      transparent: true,
      opacity: 0.74,
      side: T.DoubleSide,
      envMapIntensity: 1.65
    });

    const satinTitaniumMat = new T.MeshStandardMaterial({
      color: '#cfd5df',
      roughness: 0.24,
      metalness: 0.90,
      envMapIntensity: 1.35
    });
    const anodizedBlackMat = new T.MeshStandardMaterial({
      color: '#192133',
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.30
    });
    const champagneGoldMat = new T.MeshStandardMaterial({
      color: '#d9bd82',
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.4
    });

    // Asenkron ama anında bellekteki data URL'lerden PBR dokuları yükle
    if (asset.textures) {
      let remaining = 4;
      const loaded = {};
      const applyIfReady = (key, dataUrl, isSRGB) => {
        if (!dataUrl) { remaining--; return; }
        const img = new Image();
        img.onload = () => {
          if (key === 'baseColor') {
            loaded.baseColor = gradeBaseColorTexture(T, img, maxAniso);
          } else {
            const tex = new T.CanvasTexture(img);
            tex.anisotropy = maxAniso;
            if (isSRGB && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
            tex.needsUpdate = true;
            loaded[key] = tex;
          }
          remaining--;
          if (remaining <= 0) {
            pbrMat.color.set('#e8eefc');
            if (loaded.baseColor) pbrMat.map = loaded.baseColor;
            if (loaded.roughness) {
              pbrMat.roughness = 0.78;
              pbrMat.roughnessMap = loaded.roughness;
            }
            if (loaded.metallic) {
              pbrMat.metalness = 0.90;
              pbrMat.metalnessMap = loaded.metallic;
            }
            if (loaded.normal) {
              pbrMat.normalMap = loaded.normal;
              pbrMat.normalScale = new T.Vector2(0.58, 0.58);
            }
            pbrMat.needsUpdate = true;
            if (typeof onTexturesReady === 'function') onTexturesReady();
          }
        };
        img.src = dataUrl;
      };
      applyIfReady('baseColor', asset.textures.baseColor, true);
      applyIfReady('roughness', asset.textures.roughness, false);
      applyIfReady('metallic', asset.textures.metallic, false);
      applyIfReady('normal', asset.textures.normal, false);
    }

    const cameraRoot = new T.Group();
    const cameraImpulseGroup = new T.Group();
    cameraRoot.add(cameraImpulseGroup);

    // 1. Gerçek Ana Gövde Alt Parçası
    const bodyMesh = new T.Mesh(buildGeometry(T, asset.submeshes.body), pbrMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    cameraImpulseGroup.add(bodyMesh);

    // 2. Üst Kadranlar (Döndürülebilir Pibotlu)
    const dials = [];
    if (asset.submeshes.dials) {
      asset.submeshes.dials.forEach((dSub) => {
        const g = new T.Group();
        g.position.set(dSub.pivot[0], dSub.pivot[1], dSub.pivot[2]);
        const m = new T.Mesh(buildGeometry(T, dSub), pbrMat);
        m.castShadow = true;
        g.add(m);
        cameraImpulseGroup.add(g);
        dials.push(g);
      });
    }

    // 3. Hot-Shoe Düşük Profilli Sinema Ünitesi & "PEY MEDYA" Plakası
    const lx = asset.meta.lensAxis[0];
    const ly = asset.meta.lensAxis[1];

    const speedliteGroup = new T.Group();
    speedliteGroup.position.set(lx, 0.92, -0.24);
    cameraImpulseGroup.add(speedliteGroup);

    const shoeFoot = new T.Mesh(new T.BoxGeometry(0.44, 0.05, 0.44), anodizedBlackMat);
    shoeFoot.position.y = 0.025;
    speedliteGroup.add(shoeFoot);

    const lockWheel = new T.Mesh(new T.CylinderGeometry(0.20, 0.21, 0.035, 28), anodizedBlackMat);
    lockWheel.position.y = 0.068;
    speedliteGroup.add(lockWheel);

    const lockWheelRing = new T.Mesh(new T.TorusGeometry(0.205, 0.008, 10, 32), champagneGoldMat);
    lockWheelRing.rotation.x = Math.PI / 2;
    lockWheelRing.position.y = 0.068;
    speedliteGroup.add(lockWheelRing);

    const flashHead = new T.Mesh(new T.RoundedBoxGeometry(0.96, 0.32, 0.52, 5, 0.055), anodizedBlackMat);
    flashHead.position.set(0, 0.26, 0.14);
    flashHead.castShadow = true;
    speedliteGroup.add(flashHead);

    const xenonMat = new T.MeshStandardMaterial({
      map: makeFresnelTex(T),
      emissive: '#ffffff',
      emissiveIntensity: 0.03,
      roughness: 0.16,
      metalness: 0.25
    });
    const xenonGlass = new T.Mesh(new T.PlaneGeometry(0.82, 0.085), xenonMat);
    xenonGlass.position.set(0, 0.355, 0.404);
    speedliteGroup.add(xenonGlass);

    const badgeTex = makeBadgeTex(T);
    badgeTex.anisotropy = maxAniso;
    const badgeGroup = new T.Group();
    badgeGroup.position.set(0, 0.19, 0.412);
    badgeGroup.rotation.x = -0.04;
    const badgeBacking = new T.Mesh(new T.BoxGeometry(0.92, 0.22, 0.024), anodizedBlackMat);
    badgeGroup.add(badgeBacking);
    const badgeTrim = new T.Mesh(new T.BoxGeometry(0.94, 0.23, 0.016), champagneGoldMat);
    badgeGroup.add(badgeTrim);
    const badgeFace = new T.Mesh(
      new T.PlaneGeometry(0.88, 0.20),
      new T.MeshStandardMaterial({
        map: badgeTex,
        roughness: 0.24,
        metalness: 0.32,
        emissive: '#FFF6E4',
        emissiveMap: badgeTex,
        emissiveIntensity: 0.85
      })
    );
    badgeFace.position.z = 0.015;
    badgeGroup.add(badgeFace);
    speedliteGroup.add(badgeGroup);

    const flashHaloMat = new T.MeshBasicMaterial({
      map: makeSoftGlowTex(T),
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const flashHalo = new T.Mesh(new T.PlaneGeometry(3.2, 2.2), flashHaloMat);
    flashHalo.position.set(0, 0.355, 0.46);
    speedliteGroup.add(flashHalo);

    // 5. Gerçek 3D Modelin Ayrışabilen Objektif Bileşenleri (Optik Eksen Merkezli)
    const lensAxisGroup = new T.Group();
    lensAxisGroup.position.set(lx, ly, 0);
    cameraImpulseGroup.add(lensAxisGroup);

    const lensMount = new T.Mesh(buildGeometry(T, asset.submeshes.lensMount), pbrMat);
    const lensZoomRing = new T.Mesh(buildGeometry(T, asset.submeshes.lensZoomRing), pbrMat);
    const lensFocusRing = new T.Mesh(buildGeometry(T, asset.submeshes.lensFocusRing), pbrMat);
    const lensFrontHood = new T.Mesh(buildGeometry(T, asset.submeshes.lensFrontHood), pbrMat);
    const lensGlass = new T.Mesh(buildGeometry(T, asset.submeshes.lensGlass), lensGlassMat);

    [lensMount, lensZoomRing, lensFocusRing, lensFrontHood].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      lensAxisGroup.add(m);
    });
    lensAxisGroup.add(lensGlass);

    // İç Derinlik Kaplama Merceği & Optik Baffle Halkası
    const deepCoatGlass = new T.Mesh(
      new T.SphereGeometry(0.56, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.16),
      new T.MeshPhysicalMaterial({
        color: '#071226',
        roughness: 0.03,
        metalness: 0.12,
        clearcoat: 1.0,
        iridescence: 0.95,
        iridescenceIOR: 1.5,
        side: T.DoubleSide
      })
    );
    deepCoatGlass.rotation.x = Math.PI / 2;
    deepCoatGlass.position.z = 1.24;
    lensAxisGroup.add(deepCoatGlass);

    const baffleRing = new T.Mesh(
      new T.TorusGeometry(0.50, 0.045, 12, 42),
      new T.MeshStandardMaterial({ color: '#05070e', roughness: 0.42, metalness: 0.72 })
    );
    baffleRing.position.z = 1.26;
    lensAxisGroup.add(baffleRing);

    // Bölüm 2 Optik Ayrışma İçin İç Mekanik Elemanlar (explodeT=0 iken tamamen gizlidir)
    const sensorGroup = new T.Group();
    const sensorHousing = new T.Mesh(new T.CylinderGeometry(0.49, 0.49, 0.045, 40), anodizedBlackMat);
    sensorHousing.rotation.x = Math.PI / 2;
    sensorGroup.add(sensorHousing);
    const sensorPlate = new T.Mesh(
      new T.PlaneGeometry(0.54, 0.36),
      new T.MeshPhysicalMaterial({
        map: makeSensorTex(T),
        roughness: 0.18,
        metalness: 0.85,
        clearcoat: 1.0,
        iridescence: 0.95
      })
    );
    sensorPlate.position.z = 0.026;
    sensorGroup.add(sensorPlate);
    sensorGroup.visible = false;
    lensAxisGroup.add(sensorGroup);

    const irisAssembly = new T.Group();
    const irisRim = new T.Mesh(new T.TorusGeometry(0.64, 0.025, 14, 44), champagneGoldMat);
    irisAssembly.add(irisRim);
    const bladeMat = new T.MeshStandardMaterial({ color: '#1b2130', roughness: 0.34, metalness: 0.78 });
    const irisBlades = [];
    for (let i = 0; i < 11; i++) {
      const ang = (i / 11) * Math.PI * 2;
      const blade = new T.Mesh(new T.BoxGeometry(0.32, 0.11, 0.012), bladeMat);
      blade.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, 0.01);
      blade.rotation.z = ang + 0.52;
      irisAssembly.add(blade);
      irisBlades.push(blade);
    }
    irisAssembly.visible = false;
    lensAxisGroup.add(irisAssembly);

    const innerMeniscus = new T.Group();
    innerMeniscus.add(new T.Mesh(new T.TorusGeometry(0.56, 0.024, 14, 42), satinTitaniumMat));
    const innerGlass = new T.Mesh(
      new T.SphereGeometry(0.54, 36, 14, 0, Math.PI * 2, 0, Math.PI * 0.16),
      new T.MeshPhysicalMaterial({
        color: '#2044d8',
        roughness: 0.02,
        metalness: 0.08,
        clearcoat: 1.0,
        iridescence: 1.0,
        transparent: true,
        opacity: 0.82
      })
    );
    innerGlass.rotation.x = Math.PI / 2;
    innerMeniscus.add(innerGlass);
    innerMeniscus.visible = false;
    lensAxisGroup.add(innerMeniscus);

    const opticSpecRing = new T.Mesh(
      new T.RingGeometry(0.50, 0.68, 48),
      new T.MeshBasicMaterial({ map: makeOpticRingTex(T), side: T.DoubleSide })
    );
    opticSpecRing.visible = false;
    lensAxisGroup.add(opticSpecRing);

    // Kırmızı Kayıt LED'i (Grip Üst Ön Köşe)
    const tallyLed = new T.Mesh(
      new T.SphereGeometry(0.036, 12, 12),
      new T.MeshStandardMaterial({
        color: '#ff2036',
        emissive: '#ff1428',
        emissiveIntensity: 1.1,
        roughness: 0.18
      })
    );
    tallyLed.position.set(-0.78, 0.58, 0.54);
    cameraImpulseGroup.add(tallyLed);

    let focusRackRad = 0;
    function setFocusRack(rad) {
      focusRackRad = rad || 0;
    }

    function setExplode(explodeT, nowSec) {
      lensMount.position.z = explodeT * 0.10;
      lensZoomRing.position.z = explodeT * 0.72;
      lensZoomRing.rotation.z = -explodeT * 0.48 - focusRackRad * 0.42;
      lensFocusRing.position.z = explodeT * 1.46;
      lensFocusRing.rotation.z = explodeT * 1.40 + focusRackRad;
      lensFrontHood.position.z = explodeT * 2.18;
      lensGlass.position.z = explodeT * 2.52;
      deepCoatGlass.position.z = 1.24 + explodeT * 1.65;

      const showInternal = explodeT > 0.04;
      sensorGroup.visible = showInternal;
      irisAssembly.visible = showInternal;
      innerMeniscus.visible = showInternal;
      opticSpecRing.visible = explodeT > 0.08;

      if (showInternal) {
        const sScale = 0.55 + Math.min(1, explodeT * 1.4) * 0.45;
        sensorGroup.position.z = 0.24 + explodeT * 0.42;
        sensorGroup.scale.setScalar(sScale);

        irisAssembly.position.z = 0.72 + explodeT * 1.12;
        const dil = 0.72 + explodeT * 0.34 + Math.sin(nowSec * 2.1) * 0.03;
        irisAssembly.scale.setScalar(dil);
        irisBlades.forEach((b, idx) => {
          b.rotation.z = (idx / 11) * Math.PI * 2 + 0.52 - explodeT * 0.38;
        });

        innerMeniscus.position.z = 1.02 + explodeT * 1.72;
        innerMeniscus.scale.setScalar(0.75 + explodeT * 0.26);

        opticSpecRing.position.z = 1.36 + explodeT * 2.66;
      }
    }

    function setDialSpin(angle) {
      dials.forEach((d, idx) => {
        d.rotation.y = angle * (idx % 2 === 0 ? 1 : -0.7);
      });
    }

    function setFlashVisual(flashEnv, nowSec) {
      xenonMat.emissiveIntensity = 0.03 + flashEnv * 16.0;
      flashHaloMat.opacity = flashEnv * 0.85;
      flashHalo.scale.setScalar(0.85 + (1 - flashEnv) * 0.55);
      tallyLed.material.emissiveIntensity = 0.75 + Math.sin(nowSec * 4.5) * 0.25;
    }

    return {
      cameraRoot,
      cameraImpulseGroup,
      bodyMesh,
      dials,
      lensAxisGroup,
      speedliteGroup,
      setExplode,
      setFocusRack,
      setDialSpin,
      setFlashVisual
    };
  };
})();
