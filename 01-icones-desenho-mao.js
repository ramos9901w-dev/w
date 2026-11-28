(function(){
/* ===== Ícones desenhados à mão (extraídos do atlas desert_survival_hand_drawn_item_icons.html) ===== */
const INK_COLOR = '#16110d';
        const INK_SOFT = 'rgba(22, 17, 13, 0.72)';

        /**
         * Sets up the normalized 256x256 coordinate space centered at (x, y) with side `size`.
         */
        function withArtboard(ctx, x, y, size, drawFn) {
            ctx.save();
            ctx.translate(x, y);
            const scale = size / 256;
            ctx.scale(scale, scale);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            drawFn(ctx);
            ctx.restore();
        }

        /**
         * Draws a slightly organic, variable-pressure hand-inked stroke along a Path2D.
         * Simulates natural pencil/brush nib weight variation by layering a core stroke
         * with a subtle offset pressure pass.
         */
        function inkStroke(ctx, path, width = 4.2, color = INK_COLOR) {
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Primary crisp pencil outline
            ctx.lineWidth = width;
            ctx.stroke(path);

            // Subtle hand-drawn double-pass pressure accent (shifted 0.45px)
            ctx.translate(0.45, 0.4);
            ctx.lineWidth = width * 0.55;
            ctx.globalAlpha = 0.65;
            ctx.stroke(path);
            ctx.restore();
        }

        /**
         * Fills a shape with a base coat, clips to it, applies directional shadow wash,
         * soft gouache highlight, and subtle organic brush stippling/hatching, then inks the border.
         */
        function paintHandDrawnForm(ctx, path, opts) {
            const {
                baseColor,
                shadowColor,
                highlightColor,
                shadowOffset = [10, 14],
                highlightOffset = [-8, -10],
                outlineWidth = 4.4,
                outlineColor = INK_COLOR,
                interiorFn = null
            } = opts;

            // 1. Base Gouache Fill
            ctx.save();
            ctx.fillStyle = baseColor;
            ctx.fill(path);

            // 2. Clip interior for hand-painted shading & texture
            ctx.clip(path);

            // Soft directional shadow wash
            if (shadowColor) {
                ctx.save();
                ctx.translate(shadowOffset[0], shadowOffset[1]);
                ctx.fillStyle = shadowColor;
                ctx.globalCompositeOperation = 'multiply';
                // Draw inverted shadow border via thick stroke inside clip
                ctx.lineWidth = 28;
                ctx.strokeStyle = shadowColor;
                ctx.stroke(path);
                ctx.restore();
            }

            // Warm top-left light wash
            if (highlightColor) {
                ctx.save();
                ctx.translate(highlightOffset[0], highlightOffset[1]);
                ctx.fillStyle = highlightColor;
                ctx.globalAlpha = 0.55;
                ctx.fill(path);
                ctx.restore();
            }

            // Custom internal anatomy, scales, muscle fibers, or cross-hatching
            if (interiorFn) {
                interiorFn(ctx);
            }

            ctx.restore();

            // 3. Hand-drawn outer pencil ink line
            if (outlineWidth > 0) {
                inkStroke(ctx, path, outlineWidth, outlineColor);
            }
        }

        /**
         * Draws a tapered hand-drawn pencil line (thick in middle, pointed at ends)
         * ideal for muscle striations, feather barbs, and organic creases.
         */
        function drawTaperedStroke(ctx, x1, y1, cx, cy, x2, y2, maxWidth = 2.4, color = INK_SOFT) {
            ctx.save();
            ctx.fillStyle = color;
            const steps = 16;
            const leftPts = [];
            const rightPts = [];

            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                const mt = 1 - t;
                // Quadratic Bezier point
                const px = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
                const py = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;

                // Derivative for normal
                const dx = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
                const dy = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
                const len = Math.hypot(dx, dy) || 1;
                const nx = -dy / len;
                const ny = dx / len;

                // Taper profile (sine bell)
                const w = Math.sin(t * Math.PI) * (maxWidth * 0.5);
                leftPts.push([px + nx * w, py + ny * w]);
                rightPts.unshift([px - nx * w, py - ny * w]);
            }

            ctx.beginPath();
            ctx.moveTo(leftPts[0][0], leftPts[0][1]);
            for (const p of leftPts) ctx.lineTo(p[0], p[1]);
            for (const p of rightPts) ctx.lineTo(p[0], p[1]);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        /**
         * Subtle pencil cross-hatching texture for authentic concept-art depth.
         */
        function drawHatching(ctx, x, y, w, h, angleDeg, spacing = 6, color = 'rgba(22, 17, 13, 0.22)') {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((angleDeg * Math.PI) / 180);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            for (let i = -w / 2; i <= w / 2; i += spacing) {
                ctx.moveTo(i, -h / 2);
                ctx.lineTo(i + 2, h / 2);
            }
            ctx.stroke();
            ctx.restore();
        }


        /**
         * ============================================================================
         * 1. SNAKE MEAT — drawSnakeMeat(ctx, x, y, size)
         * ============================================================================
         * Curved serpentine fillet cut showing rich crimson-pink muscle bands,
         * pale sinew fascia, a cross-section cut end, and hand-inked striations.
         */
        function drawSnakeMeat(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // Main S-curved muscular fillet silhouette
                const bodyPath = new Path2D();
                bodyPath.moveTo(46, 178);
                bodyPath.bezierCurveTo(32, 152, 48, 108, 86, 86);
                bodyPath.bezierCurveTo(124, 64, 154, 42, 192, 48);
                bodyPath.bezierCurveTo(214, 52, 224, 72, 212, 92);
                bodyPath.bezierCurveTo(196, 118, 162, 126, 136, 148);
                bodyPath.bezierCurveTo(112, 168, 102, 202, 74, 206);
                bodyPath.bezierCurveTo(58, 208, 52, 192, 46, 178);
                bodyPath.closePath();

                paintHandDrawnForm(c, bodyPath, {
                    baseColor: '#c94f4d',
                    shadowColor: 'rgba(105, 24, 28, 0.55)',
                    highlightColor: '#eb867e',
                    shadowOffset: [8, 12],
                    highlightOffset: [-6, -8],
                    outlineWidth: 4.6,
                    interiorFn: (ic) => {
                        // Deep crimson lower muscle belly
                        ic.fillStyle = '#992d32';
                        ic.beginPath();
                        ic.moveTo(45, 185);
                        ic.bezierCurveTo(85, 195, 115, 155, 145, 132);
                        ic.bezierCurveTo(175, 110, 205, 102, 218, 82);
                        ic.lineTo(220, 140);
                        ic.lineTo(60, 220);
                        ic.closePath();
                        ic.fill();

                        // Pale pinkish-cream connective fascia & fat marbling
                        ic.strokeStyle = '#f2b8ad';
                        ic.lineWidth = 3.2;
                        const marbling = [
                            [72, 156, 108, 128, 146, 106],
                            [96, 112, 134, 88, 176, 68],
                            [60, 176, 92, 158, 122, 136]
                        ];
                        marbling.forEach(([x1, y1, cx, cy, x2, y2]) => {
                            ic.beginPath();
                            ic.moveTo(x1, y1);
                            ic.quadraticCurveTo(cx, cy, x2, y2);
                            ic.stroke();
                        });

                        // Segmented reptilian muscle chevrons (myomeres)
                        const chevrons = [
                            [64, 144, 82, 156, 74, 178],
                            [82, 122, 104, 134, 96, 158],
                            [104, 102, 126, 112, 118, 136],
                            [126, 84, 148, 94, 142, 116],
                            [150, 68, 170, 78, 166, 98],
                            [174, 56, 192, 66, 188, 84]
                        ];
                        chevrons.forEach(([x1, y1, cx, cy, x2, y2]) => {
                            drawTaperedStroke(ic, x1, y1, cx, cy, x2, y2, 2.6, 'rgba(56, 14, 16, 0.65)');
                        });

                        // Specular wet-meat highlights along top ridge
                        ic.strokeStyle = 'rgba(255, 224, 214, 0.72)';
                        ic.lineWidth = 2.4;
                        ic.beginPath();
                        ic.moveTo(86, 98);
                        ic.quadraticCurveTo(126, 74, 166, 58);
                        ic.stroke();

                        // Pencil shading cross-hatch along underside
                        drawHatching(ic, 145, 135, 70, 30, -35, 6, 'rgba(30, 8, 10, 0.32)');
                    }
                });

                // Front Cross-Section Cut Face (shows oval raw meat end & central spine cartilage)
                const cutFace = new Path2D();
                cutFace.moveTo(46, 178);
                cutFace.bezierCurveTo(38, 160, 52, 142, 70, 148);
                cutFace.bezierCurveTo(88, 154, 92, 182, 78, 198);
                cutFace.bezierCurveTo(66, 208, 52, 196, 46, 178);
                cutFace.closePath();

                paintHandDrawnForm(c, cutFace, {
                    baseColor: '#e37b74',
                    shadowColor: 'rgba(130, 35, 38, 0.45)',
                    highlightColor: '#f7b2aa',
                    outlineWidth: 3.8,
                    interiorFn: (ic) => {
                        // Concentric muscle rings inside cut
                        ic.strokeStyle = '#a83639';
                        ic.lineWidth = 1.8;
                        ic.beginPath();
                        ic.ellipse(66, 174, 12, 16, -0.3, 0, Math.PI * 2);
                        ic.stroke();

                        // Small pale central vertebrae/tendon core
                        ic.fillStyle = '#f7e6d4';
                        ic.strokeStyle = INK_COLOR;
                        ic.lineWidth = 2.0;
                        ic.beginPath();
                        ic.ellipse(66, 174, 5, 6.5, -0.3, 0, Math.PI * 2);
                        ic.fill();
                        ic.stroke();
                    }
                });

                // Tail taper tip fold on upper-right
                const tailTip = new Path2D();
                tailTip.moveTo(192, 48);
                tailTip.bezierCurveTo(212, 44, 226, 58, 218, 76);
                tailTip.bezierCurveTo(212, 88, 196, 84, 190, 72);
                tailTip.bezierCurveTo(186, 62, 186, 52, 192, 48);
                tailTip.closePath();

                paintHandDrawnForm(c, tailTip, {
                    baseColor: '#d96662',
                    shadowColor: 'rgba(110, 26, 28, 0.4)',
                    highlightColor: '#f29e96',
                    outlineWidth: 3.4
                });
            });
        }


        /**
         * ============================================================================
         * 2. SNAKE SKIN — drawSnakeSkin(ctx, x, y, size)
         * ============================================================================
         * Naturally curved, rolled shed desert viper/rattlesnake hide featuring
         * diamond dorsal markings, overlapping ventral belly plates, and sandy tones.
         */
        function drawSnakeSkin(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // Back curled underside flap (adds 3D rolled depth)
                const underCurl = new Path2D();
                underCurl.moveTo(158, 52);
                underCurl.bezierCurveTo(195, 46, 224, 68, 212, 98);
                underCurl.bezierCurveTo(202, 120, 172, 118, 152, 102);
                underCurl.closePath();

                paintHandDrawnForm(c, underCurl, {
                    baseColor: '#b5986d',
                    shadowColor: 'rgba(65, 48, 28, 0.55)',
                    outlineWidth: 4.0,
                    interiorFn: (ic) => {
                        // Ribbed belly scales on underside
                        ic.strokeStyle = '#6e5636';
                        ic.lineWidth = 2.0;
                        for (let i = 0; i < 6; i++) {
                            ic.beginPath();
                            ic.moveTo(160 + i * 8, 54 + i * 6);
                            ic.quadraticCurveTo(182 + i * 5, 68 + i * 6, 206, 86 + i * 3);
                            ic.stroke();
                        }
                    }
                });

                // Main S-draped dorsal snake pelt silhouette
                const peltPath = new Path2D();
                peltPath.moveTo(36, 176);
                peltPath.bezierCurveTo(32, 148, 56, 124, 88, 104);
                peltPath.bezierCurveTo(120, 84, 134, 48, 172, 46);
                peltPath.bezierCurveTo(196, 45, 206, 66, 192, 92);
                peltPath.bezierCurveTo(176, 120, 156, 148, 124, 174);
                peltPath.bezierCurveTo(96, 196, 64, 214, 44, 202);
                peltPath.bezierCurveTo(34, 196, 38, 184, 36, 176);
                peltPath.closePath();

                paintHandDrawnForm(c, peltPath, {
                    baseColor: '#d9be8f',
                    shadowColor: 'rgba(92, 68, 38, 0.48)',
                    highlightColor: '#f2dec0',
                    shadowOffset: [10, 12],
                    highlightOffset: [-8, -8],
                    outlineWidth: 4.5,
                    interiorFn: (ic) => {
                        // Fine cross-hatched diamond scale mesh across entire pelt
                        ic.strokeStyle = 'rgba(94, 70, 42, 0.34)';
                        ic.lineWidth = 1.3;
                        for (let offset = -120; offset <= 220; offset += 11) {
                            ic.beginPath();
                            ic.moveTo(offset, 30);
                            ic.lineTo(offset + 140, 220);
                            ic.stroke();

                            ic.beginPath();
                            ic.moveTo(offset + 140, 30);
                            ic.lineTo(offset, 220);
                            ic.stroke();
                        }

                        // Distinctive Desert Viper Saddle / Diamond Markings
                        const diamonds = [
                            { cx: 164, cy: 70, rx: 18, ry: 12, rot: -0.65 },
                            { cx: 136, cy: 102, rx: 22, ry: 14, rot: -0.62 },
                            { cx: 104, cy: 134, rx: 23, ry: 15, rot: -0.58 },
                            { cx: 70, cy: 166, rx: 19, ry: 13, rot: -0.55 }
                        ];

                        diamonds.forEach((d) => {
                            ic.save();
                            ic.translate(d.cx, d.cy);
                            ic.rotate(d.rot);

                            // Outer dark umber diamond border
                            ic.fillStyle = '#5c4126';
                            ic.beginPath();
                            ic.moveTo(0, -d.ry);
                            ic.lineTo(d.rx, 0);
                            ic.lineTo(0, d.ry);
                            ic.lineTo(-d.rx, 0);
                            ic.closePath();
                            ic.fill();

                            // Inner warm tan diamond core
                            ic.fillStyle = '#a87d4c';
                            ic.beginPath();
                            ic.moveTo(0, -d.ry * 0.55);
                            ic.lineTo(d.rx * 0.55, 0);
                            ic.lineTo(0, d.ry * 0.55);
                            ic.lineTo(-d.rx * 0.55, 0);
                            ic.closePath();
                            ic.fill();
                            ic.restore();
                        });

                        // Lateral dark spots along skin edge
                        const spots = [
                            [142, 66], [114, 96], [82, 126], [52, 156],
                            [174, 98], [148, 130], [118, 160], [84, 186]
                        ];
                        ic.fillStyle = 'rgba(72, 50, 28, 0.72)';
                        spots.forEach(([sx, sy]) => {
                            ic.beginPath();
                            ic.ellipse(sx, sy, 5, 3.5, -0.5, 0, Math.PI * 2);
                            ic.fill();
                        });

                        // Individual highlighted scale flecks for tactile surface texture
                        ic.fillStyle = 'rgba(255, 246, 228, 0.65)';
                        const flecks = [
                            [152, 82], [124, 114], [92, 146], [62, 174],
                            [168, 62], [134, 92], [102, 122]
                        ];
                        flecks.forEach(([fx, fy]) => {
                            ic.beginPath();
                            ic.arc(fx, fy, 2.1, 0, Math.PI * 2);
                            ic.fill();
                        });
                    }
                });

                // Rolled bottom-left scroll lip (gives authentic rolled leather/hide look)
                const scrollRoll = new Path2D();
                scrollRoll.moveTo(36, 176);
                scrollRoll.bezierCurveTo(46, 164, 72, 172, 78, 190);
                scrollRoll.bezierCurveTo(82, 204, 62, 214, 44, 206);
                scrollRoll.bezierCurveTo(32, 200, 30, 184, 36, 176);
                scrollRoll.closePath();

                paintHandDrawnForm(c, scrollRoll, {
                    baseColor: '#efe0c2',
                    shadowColor: 'rgba(110, 84, 50, 0.45)',
                    highlightColor: '#fff8eb',
                    outlineWidth: 3.8,
                    interiorFn: (ic) => {
                        // Spiral curl line inside the rolled skin edge
                        ic.strokeStyle = INK_COLOR;
                        ic.lineWidth = 2.6;
                        ic.beginPath();
                        ic.moveTo(46, 192);
                        ic.bezierCurveTo(46, 182, 62, 182, 64, 192);
                        ic.bezierCurveTo(65, 199, 54, 201, 53, 194);
                        ic.stroke();
                    }
                });
            });
        }


        /**
         * ============================================================================
         * 3. SCORPION — drawScorpion(ctx, x, y, size)
         * ============================================================================
         * Full desert emperor/deathstalker scorpion: 8 jointed legs, large segmented
         * pedipalp pincers, armored carapace plates, and curved 5-segment metasoma
         * tail terminating in a venomous stinger.
         */
        function drawScorpion(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // Helper to draw a jointed arthropod leg
                const drawLeg = (pts, width = 5.5) => {
                    const legPath = new Path2D();
                    legPath.moveTo(pts[0][0], pts[0][1]);
                    for (let i = 1; i < pts.length; i++) {
                        legPath.lineTo(pts[i][0], pts[i][1]);
                    }
                    c.save();
                    c.lineCap = 'round';
                    c.lineJoin = 'round';
                    // Black pencil casing
                    c.strokeStyle = INK_COLOR;
                    c.lineWidth = width + 4.4;
                    c.stroke(legPath);
                    // Sandy-ochre chitin base
                    c.strokeStyle = '#c48f45';
                    c.lineWidth = width;
                    c.stroke(legPath);
                    // Highlight ridge
                    c.strokeStyle = '#e6b86a';
                    c.lineWidth = width * 0.38;
                    c.stroke(legPath);
                    c.restore();

                    // Joint dark dot accents
                    for (let i = 1; i < pts.length - 1; i++) {
                        c.fillStyle = '#4a2e16';
                        c.beginPath();
                        c.arc(pts[i][0], pts[i][1], width * 0.42, 0, Math.PI * 2);
                        c.fill();
                    }
                };

                // 1. EIGHT WALKING LEGS (4 left, 4 right) drawn behind body
                // Left 4 legs
                drawLeg([[96, 126], [68, 114], [48, 124], [34, 140]], 5.0);
                drawLeg([[94, 140], [62, 136], [42, 152], [30, 172]], 5.2);
                drawLeg([[96, 154], [64, 160], [46, 180], [38, 202]], 5.2);
                drawLeg([[102, 168], [74, 182], [60, 206], [56, 224]], 4.8);

                // Right 4 legs
                drawLeg([[142, 134], [172, 128], [192, 142], [204, 160]], 5.0);
                drawLeg([[140, 148], [174, 152], [194, 170], [204, 190]], 5.2);
                drawLeg([[136, 162], [168, 174], [184, 196], [190, 216]], 5.2);
                drawLeg([[128, 174], [154, 194], [166, 216], [166, 232]], 4.8);

                // 2. CURVED SEGMENTED TAIL (Metasoma) & STINGER (Telson)
                const tailSegments = [
                    { x: 124, y: 184, rx: 14, ry: 12, rot: 0.3 },
                    { x: 142, y: 194, rx: 13, ry: 11, rot: -0.2 },
                    { x: 162, y: 186, rx: 12, ry: 10.5, rot: -0.75 },
                    { x: 176, y: 166, rx: 11.5, ry: 9.5, rot: -1.25 },
                    { x: 178, y: 142, rx: 11, ry: 9, rot: -1.65 },
                    { x: 170, y: 118, rx: 10, ry: 8.5, rot: -2.05 }
                ];

                tailSegments.forEach((seg, idx) => {
                    const p = new Path2D();
                    p.ellipse(seg.x, seg.y, seg.rx, seg.ry, seg.rot, 0, Math.PI * 2);
                    paintHandDrawnForm(c, p, {
                        baseColor: idx % 2 === 0 ? '#b87d35' : '#9e6526',
                        shadowColor: 'rgba(42, 22, 8, 0.55)',
                        highlightColor: '#e8b968',
                        outlineWidth: 3.8,
                        interiorFn: (ic) => {
                            // Armored keel line
                            ic.strokeStyle = '#4a2a10';
                            ic.lineWidth = 1.6;
                            ic.beginPath();
                            ic.arc(seg.x, seg.y, seg.rx * 0.55, seg.rot - 0.8, seg.rot + 0.8);
                            ic.stroke();
                        }
                    });
                });

                // Venomous Bulb & Curved Stinger
                const telsonPath = new Path2D();
                telsonPath.moveTo(166, 112);
                telsonPath.bezierCurveTo(154, 106, 146, 94, 152, 82);
                telsonPath.bezierCurveTo(156, 72, 146, 62, 134, 62); // sharp stinger point
                telsonPath.bezierCurveTo(148, 56, 166, 64, 168, 80);
                telsonPath.bezierCurveTo(170, 92, 174, 104, 166, 112);
                telsonPath.closePath();

                paintHandDrawnForm(c, telsonPath, {
                    baseColor: '#7a351c',
                    shadowColor: 'rgba(30, 10, 5, 0.6)',
                    highlightColor: '#d97648',
                    outlineWidth: 3.8,
                    interiorFn: (ic) => {
                        // Dark obsidian stinger tip
                        ic.fillStyle = '#1f120d';
                        ic.beginPath();
                        ic.moveTo(152, 74);
                        ic.lineTo(134, 62);
                        ic.lineTo(155, 62);
                        ic.closePath();
                        ic.fill();
                    }
                });

                // 3. LEFT & RIGHT PEDIPALP ARMS + LARGE PINCERS (Chelae)
                const drawPincer = (isLeft) => {
                    // Arm segments
                    if (isLeft) {
                        drawLeg([[96, 112], [74, 96], [66, 74]], 6.8);
                    } else {
                        drawLeg([[132, 118], [148, 96], [144, 72]], 6.8);
                    }

                    // Pincer Claw
                    const claw = new Path2D();
                    if (isLeft) {
                        claw.moveTo(64, 78);
                        claw.bezierCurveTo(46, 70, 42, 48, 54, 32);
                        claw.bezierCurveTo(60, 24, 66, 32, 62, 46);
                        claw.bezierCurveTo(60, 54, 66, 56, 70, 46);
                        claw.bezierCurveTo(74, 34, 82, 26, 84, 36);
                        claw.bezierCurveTo(88, 54, 80, 74, 64, 78);
                    } else {
                        claw.moveTo(142, 76);
                        claw.bezierCurveTo(128, 68, 126, 46, 138, 30);
                        claw.bezierCurveTo(144, 22, 150, 32, 146, 46);
                        claw.bezierCurveTo(144, 54, 150, 56, 154, 46);
                        claw.bezierCurveTo(158, 34, 166, 28, 168, 38);
                        claw.bezierCurveTo(170, 56, 160, 74, 142, 76);
                    }
                    claw.closePath();

                    paintHandDrawnForm(c, claw, {
                        baseColor: '#8c4c22',
                        shadowColor: 'rgba(38, 18, 8, 0.55)',
                        highlightColor: '#cf8346',
                        outlineWidth: 4.0,
                        interiorFn: (ic) => {
                            // Serrated inner pinch ridge
                            ic.strokeStyle = INK_COLOR;
                            ic.lineWidth = 1.6;
                            ic.beginPath();
                            if (isLeft) {
                                ic.moveTo(62, 48);
                                ic.lineTo(66, 56);
                                ic.lineTo(70, 48);
                            } else {
                                ic.moveTo(146, 48);
                                ic.lineTo(150, 56);
                                ic.lineTo(154, 48);
                            }
                            ic.stroke();
                        }
                    });
                };

                drawPincer(true);
                drawPincer(false);

                // 4. CENTRAL ARMORED CARAPACE & SEGMENTED ABDOMEN (Mesosoma)
                const bodyPath = new Path2D();
                bodyPath.moveTo(108, 102);
                bodyPath.bezierCurveTo(126, 100, 142, 112, 142, 132);
                bodyPath.bezierCurveTo(144, 156, 136, 178, 120, 186);
                bodyPath.bezierCurveTo(102, 184, 90, 164, 90, 140);
                bodyPath.bezierCurveTo(90, 118, 96, 104, 108, 102);
                bodyPath.closePath();

                paintHandDrawnForm(c, bodyPath, {
                    baseColor: '#5c381c',
                    shadowColor: 'rgba(22, 12, 5, 0.65)',
                    highlightColor: '#a66d38',
                    shadowOffset: [8, 10],
                    highlightOffset: [-6, -6],
                    outlineWidth: 4.5,
                    interiorFn: (ic) => {
                        // Head shield (Prosoma) darker plate
                        ic.fillStyle = '#3d2310';
                        ic.beginPath();
                        ic.ellipse(115, 115, 21, 14, 0.1, 0, Math.PI * 2);
                        ic.fill();

                        // 6 Overlapping dorsal tergite armor plates
                        const plateYs = [128, 139, 150, 161, 172];
                        plateYs.forEach((py, idx) => {
                            const w = 24 - idx * 2.2;
                            ic.strokeStyle = INK_COLOR;
                            ic.lineWidth = 2.4;
                            ic.beginPath();
                            ic.moveTo(116 - w, py);
                            ic.quadraticCurveTo(116, py + 5, 116 + w, py);
                            ic.stroke();

                            // Warm amber edge highlight above each plate seam
                            ic.strokeStyle = '#c98a49';
                            ic.lineWidth = 1.6;
                            ic.beginPath();
                            ic.moveTo(116 - w + 3, py - 2.5);
                            ic.quadraticCurveTo(116, py + 2.5, 116 + w - 3, py - 2.5);
                            ic.stroke();
                        });

                        // Dorsal median keel ridge
                        ic.strokeStyle = '#d99e5b';
                        ic.lineWidth = 2.2;
                        ic.beginPath();
                        ic.moveTo(115, 112);
                        ic.lineTo(118, 178);
                        ic.stroke();

                        // Median eyes (two tiny glossy beads on cephalothorax)
                        ic.fillStyle = '#120b07';
                        ic.beginPath();
                        ic.arc(110, 111, 2.2, 0, Math.PI * 2);
                        ic.arc(119, 111, 2.2, 0, Math.PI * 2);
                        ic.fill();
                    }
                });
            });
        }


        /**
         * ============================================================================
         * 4. CROCODILE MEAT — drawCrocodileMeat(ctx, x, y, size)
         * ============================================================================
         * Thick, primal steak/tail-cut chunk of crocodile meat featuring pale-pink
         * white-meat muscle blocks, rich crimson red-meat marbling, white fat cap,
         * and a cross-cut vertebra bone core.
         */
        function drawCrocodileMeat(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // Thick 3D side-wall of the steak chunk (gives hefty slab depth)
                const slabDepth = new Path2D();
                slabDepth.moveTo(42, 134);
                slabDepth.bezierCurveTo(40, 166, 68, 198, 116, 206);
                slabDepth.bezierCurveTo(168, 214, 212, 186, 216, 152);
                slabDepth.lineTo(214, 132);
                slabDepth.lineTo(44, 120);
                slabDepth.closePath();

                paintHandDrawnForm(c, slabDepth, {
                    baseColor: '#9e3538',
                    shadowColor: 'rgba(54, 14, 16, 0.6)',
                    outlineWidth: 4.5,
                    interiorFn: (ic) => {
                        // Vertical meat grain striations along the thick cut edge
                        ic.strokeStyle = 'rgba(48, 12, 14, 0.55)';
                        ic.lineWidth = 2.0;
                        for (let gx = 54; gx <= 204; gx += 12) {
                            ic.beginPath();
                            ic.moveTo(gx, 145);
                            ic.quadraticCurveTo(gx + 3, 172, gx - 1, 198);
                            ic.stroke();
                        }
                        // Bottom fat rind strip
                        ic.fillStyle = '#e8d5c3';
                        ic.beginPath();
                        ic.moveTo(44, 162);
                        ic.bezierCurveTo(75, 196, 155, 206, 212, 164);
                        ic.lineTo(208, 182);
                        ic.bezierCurveTo(150, 216, 75, 206, 46, 174);
                        ic.closePath();
                        ic.fill();
                    }
                });

                // Top Steak Face (organic triangular/wedge tail-steak silhouette)
                const topSteak = new Path2D();
                topSteak.moveTo(44, 126);
                topSteak.bezierCurveTo(40, 92, 78, 56, 126, 52);
                topSteak.bezierCurveTo(172, 48, 216, 82, 216, 124);
                topSteak.bezierCurveTo(216, 158, 174, 182, 124, 180);
                topSteak.bezierCurveTo(76, 178, 46, 154, 44, 126);
                topSteak.closePath();

                paintHandDrawnForm(c, topSteak, {
                    baseColor: '#d96462',
                    shadowColor: 'rgba(115, 28, 32, 0.42)',
                    highlightColor: '#f59f98',
                    shadowOffset: [8, 10],
                    highlightOffset: [-8, -8],
                    outlineWidth: 4.6,
                    interiorFn: (ic) => {
                        // Crocodile meat has distinctive pale pinkish-peach muscle lobes
                        ic.fillStyle = '#eba096';
                        ic.beginPath();
                        ic.moveTo(64, 114);
                        ic.bezierCurveTo(68, 84, 108, 66, 144, 72);
                        ic.bezierCurveTo(176, 78, 194, 102, 184, 128);
                        ic.bezierCurveTo(172, 152, 126, 158, 92, 148);
                        ic.bezierCurveTo(68, 142, 62, 128, 64, 114);
                        ic.closePath();
                        ic.fill();

                        // Rich crimson inner muscle block around bone
                        ic.fillStyle = '#bd4244';
                        ic.beginPath();
                        ic.ellipse(116, 116, 36, 26, -0.2, 0, Math.PI * 2);
                        ic.fill();

                        // White/cream connective tissue septa dividing muscle bundles
                        ic.strokeStyle = '#f7e1d4';
                        ic.lineWidth = 3.0;
                        const septa = [
                            [116, 116, 94, 86, 86, 62],
                            [116, 116, 148, 88, 176, 74],
                            [116, 116, 154, 126, 196, 138],
                            [116, 116, 92, 142, 78, 166],
                            [116, 116, 76, 114, 48, 118]
                        ];
                        septa.forEach(([x1, y1, cx, cy, x2, y2]) => {
                            ic.beginPath();
                            ic.moveTo(x1, y1);
                            ic.quadraticCurveTo(cx, cy, x2, y2);
                            ic.stroke();
                        });

                        // Hand-drawn muscle grain strokes inside each lobe
                        drawTaperedStroke(ic, 96, 82, 116, 76, 138, 82, 2.2, 'rgba(92, 22, 24, 0.5)');
                        drawTaperedStroke(ic, 148, 96, 166, 108, 172, 124, 2.2, 'rgba(92, 22, 24, 0.5)');
                        drawTaperedStroke(ic, 88, 144, 114, 154, 142, 148, 2.2, 'rgba(92, 22, 24, 0.5)');

                        // Cross-hatched shading near right edge
                        drawHatching(ic, 182, 112, 34, 44, 25, 6, 'rgba(48, 12, 14, 0.25)');
                    }
                });

                // Central Vertebra Bone Cross-Section (authentic butcher-cut detail)
                const bonePath = new Path2D();
                bonePath.moveTo(104, 106);
                bonePath.bezierCurveTo(112, 98, 126, 100, 130, 110);
                bonePath.bezierCurveTo(134, 120, 124, 130, 112, 128);
                bonePath.bezierCurveTo(100, 126, 98, 114, 104, 106);
                bonePath.closePath();

                paintHandDrawnForm(c, bonePath, {
                    baseColor: '#f5ead6',
                    shadowColor: 'rgba(138, 114, 86, 0.45)',
                    highlightColor: '#ffffff',
                    outlineWidth: 3.6,
                    interiorFn: (ic) => {
                        // Bone marrow center
                        ic.fillStyle = '#9c3b3b';
                        ic.beginPath();
                        ic.ellipse(115, 114, 6.5, 5, -0.2, 0, Math.PI * 2);
                        ic.fill();
                    }
                });
            });
        }


        /**
         * ============================================================================
         * 5. CROCODILE SKIN — drawCrocodileSkin(ctx, x, y, size)
         * ============================================================================
         * Heavy armored section of crocodile hide with raised dorsal osteoderm scutes,
         * thick square/rectangular belly & flank plates, deep olive-moss green and
         * earthy umber tones, and strong inked crevices.
         */
        function drawCrocodileSkin(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // Thick leather-hide edge thickness on bottom-right
                const hideEdge = new Path2D();
                hideEdge.moveTo(42, 168);
                hideEdge.bezierCurveTo(72, 198, 142, 212, 198, 184);
                hideEdge.bezierCurveTo(214, 174, 222, 152, 218, 132);
                hideEdge.lineTo(208, 122);
                hideEdge.lineTo(44, 154);
                hideEdge.closePath();

                paintHandDrawnForm(c, hideEdge, {
                    baseColor: '#59472e',
                    shadowColor: 'rgba(26, 20, 12, 0.65)',
                    outlineWidth: 4.4,
                    interiorFn: (ic) => {
                        // Raw suede leather underside texture
                        drawHatching(ic, 130, 180, 130, 30, -12, 6, 'rgba(20, 15, 10, 0.4)');
                    }
                });

                // Main Irregular Armored Crocodile Hide Silhouette
                const hidePath = new Path2D();
                hidePath.moveTo(44, 96);
                hidePath.bezierCurveTo(54, 66, 94, 46, 138, 46);
                hidePath.bezierCurveTo(176, 46, 208, 66, 216, 102);
                hidePath.bezierCurveTo(222, 132, 206, 168, 174, 182);
                hidePath.bezierCurveTo(132, 198, 72, 192, 44, 166);
                hidePath.bezierCurveTo(30, 152, 34, 122, 44, 96);
                hidePath.closePath();

                paintHandDrawnForm(c, hidePath, {
                    baseColor: '#4e6336',
                    shadowColor: 'rgba(26, 36, 16, 0.55)',
                    highlightColor: '#7c9654',
                    shadowOffset: [10, 12],
                    highlightOffset: [-8, -8],
                    outlineWidth: 4.6,
                    interiorFn: (ic) => {
                        // Warm earthy brown border wash around edges of hide
                        ic.strokeStyle = 'rgba(92, 72, 40, 0.55)';
                        ic.lineWidth = 18;
                        ic.stroke(hidePath);

                        // Helper to draw a raised 3D crocodile scute / osteoderm plate
                        const drawScute = (cx, cy, rx, ry, rot, isRidged = false) => {
                            ic.save();
                            ic.translate(cx, cy);
                            ic.rotate(rot);

                            const p = new Path2D();
                            p.moveTo(-rx, -ry * 0.65);
                            p.quadraticCurveTo(0, -ry * 1.15, rx, -ry * 0.65);
                            p.quadraticCurveTo(rx * 1.15, 0, rx, ry * 0.65);
                            p.quadraticCurveTo(0, ry * 1.15, -rx, ry * 0.65);
                            p.quadraticCurveTo(-rx * 1.15, 0, -rx, -ry * 0.65);
                            p.closePath();

                            // Dark crevice shadow beneath scute
                            ic.save();
                            ic.translate(2.5, 3.5);
                            ic.fillStyle = '#1b2412';
                            ic.fill(p);
                            ic.restore();

                            // Scute body fill
                            ic.fillStyle = isRidged ? '#5e753e' : '#6b8248';
                            ic.fill(p);

                            // Top-left moss highlight on plate
                            ic.save();
                            ic.clip(p);
                            ic.fillStyle = '#92ab68';
                            ic.beginPath();
                            ic.ellipse(-rx * 0.3, -ry * 0.35, rx * 0.75, ry * 0.55, 0, 0, Math.PI * 2);
                            ic.fill();

                            // Central raised bony keel ridge on dorsal scutes
                            if (isRidged) {
                                ic.fillStyle = '#3d4f28';
                                ic.beginPath();
                                ic.ellipse(0, 2, rx * 0.65, ry * 0.25, 0, 0, Math.PI * 2);
                                ic.fill();

                                ic.strokeStyle = '#b4cc86';
                                ic.lineWidth = 2.0;
                                ic.beginPath();
                                ic.moveTo(-rx * 0.6, -1);
                                ic.lineTo(rx * 0.6, -1);
                                ic.stroke();
                            }
                            ic.restore();

                            // Crisp hand-drawn black outline around individual plate
                            ic.strokeStyle = INK_COLOR;
                            ic.lineWidth = 2.8;
                            ic.stroke(p);

                            ic.restore();
                        };

                        // Row 1 (Upper-left flank scales)
                        drawScute(84, 72, 14, 10, -0.35, false);
                        drawScute(118, 66, 15, 10, -0.25, false);
                        drawScute(152, 68, 14, 10, -0.15, false);

                        // Row 2 (Primary Dorsal Osteoderm Ridge — heavy keeled plates)
                        drawScute(66, 104, 17, 13, -0.35, true);
                        drawScute(106, 98, 19, 14, -0.28, true);
                        drawScute(148, 96, 19, 14, -0.22, true);
                        drawScute(186, 102, 16, 12, -0.15, true);

                        // Row 3 (Secondary Dorsal Osteoderm Ridge)
                        drawScute(62, 140, 17, 13, -0.32, true);
                        drawScute(102, 136, 20, 14, -0.25, true);
                        drawScute(146, 134, 20, 14, -0.18, true);
                        drawScute(186, 136, 16, 12, -0.12, true);

                        // Row 4 (Lower transitional flank scales)
                        drawScute(86, 168, 16, 11, -0.22, false);
                        drawScute(128, 168, 17, 11, -0.15, false);
                        drawScute(166, 164, 15, 10, -0.10, false);
                    }
                });
            });
        }


        /**
         * ============================================================================
         * 6. BIRD MEAT — drawBirdMeat(ctx, x, y, size)
         * ============================================================================
         * Recognizable plump poultry/desert-fowl drumstick & thigh cut with warm
         * rosy-pink flesh, exposed white leg bone with double-condyle knuckle joint,
         * and delicate hand-drawn muscle striations.
         */
        function drawBirdMeat(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // 1. Exposed Ivory Leg Bone & Knuckle Joint (extends top-right)
                const bonePath = new Path2D();
                bonePath.moveTo(148, 86);
                bonePath.lineTo(182, 54);
                bonePath.bezierCurveTo(184, 42, 198, 36, 208, 44);
                bonePath.bezierCurveTo(214, 48, 212, 56, 208, 60);
                bonePath.bezierCurveTo(216, 62, 222, 72, 214, 82);
                bonePath.bezierCurveTo(206, 90, 194, 86, 190, 78);
                bonePath.lineTo(162, 106);
                bonePath.closePath();

                paintHandDrawnForm(c, bonePath, {
                    baseColor: '#f2e4ce',
                    shadowColor: 'rgba(135, 110, 82, 0.45)',
                    highlightColor: '#ffffff',
                    outlineWidth: 4.2,
                    interiorFn: (ic) => {
                        // Knuckle joint crease line
                        ic.strokeStyle = INK_COLOR;
                        ic.lineWidth = 2.2;
                        ic.beginPath();
                        ic.moveTo(194, 56);
                        ic.quadraticCurveTo(200, 62, 206, 60);
                        ic.stroke();
                    }
                });

                // 2. Plump Raw Bird Drumstick / Thigh Flesh
                const meatPath = new Path2D();
                meatPath.moveTo(46, 174);
                meatPath.bezierCurveTo(32, 152, 42, 112, 74, 90);
                meatPath.bezierCurveTo(104, 70, 138, 72, 158, 86);
                meatPath.bezierCurveTo(174, 98, 172, 128, 152, 156);
                meatPath.bezierCurveTo(130, 186, 94, 208, 66, 202);
                meatPath.bezierCurveTo(54, 198, 52, 184, 46, 174);
                meatPath.closePath();

                paintHandDrawnForm(c, meatPath, {
                    baseColor: '#e37876',
                    shadowColor: 'rgba(128, 38, 42, 0.46)',
                    highlightColor: '#f7b2ac',
                    shadowOffset: [10, 12],
                    highlightOffset: [-8, -8],
                    outlineWidth: 4.6,
                    interiorFn: (ic) => {
                        // Darker red muscle belly on lower-right curve
                        ic.fillStyle = '#bd484b';
                        ic.beginPath();
                        ic.moveTo(54, 186);
                        ic.bezierCurveTo(92, 194, 134, 166, 158, 124);
                        ic.bezierCurveTo(168, 108, 168, 94, 160, 86);
                        ic.lineTo(185, 135);
                        ic.lineTo(95, 215);
                        ic.closePath();
                        ic.fill();

                        // Pale poultry tendon/skin sheen along upper contour
                        ic.fillStyle = '#f5b8ae';
                        ic.beginPath();
                        ic.ellipse(98, 108, 36, 16, -0.58, 0, Math.PI * 2);
                        ic.fill();

                        // Delicate poultry muscle fibers curving toward the bone shaft
                        const fibers = [
                            [66, 148, 98, 122, 138, 96],
                            [76, 166, 112, 138, 148, 106],
                            [92, 180, 126, 152, 156, 118],
                            [58, 132, 88, 108, 126, 86]
                        ];
                        fibers.forEach(([x1, y1, cx, cy, x2, y2]) => {
                            drawTaperedStroke(ic, x1, y1, cx, cy, x2, y2, 2.2, 'rgba(92, 24, 28, 0.5)');
                        });

                        // Crisp glossy highlight arcs
                        ic.strokeStyle = 'rgba(255, 232, 224, 0.78)';
                        ic.lineWidth = 2.6;
                        ic.beginPath();
                        ic.moveTo(64, 116);
                        ic.quadraticCurveTo(88, 94, 118, 84);
                        ic.stroke();

                        // Subtle pencil hatching on underside
                        drawHatching(ic, 122, 168, 56, 24, -38, 6, 'rgba(42, 12, 14, 0.26)');
                    }
                });

                // 3. Torn Tendon / Cuff Ring where bone emerges from meat
                const cuffPath = new Path2D();
                cuffPath.moveTo(146, 84);
                cuffPath.bezierCurveTo(154, 80, 166, 92, 164, 104);
                cuffPath.bezierCurveTo(162, 112, 152, 108, 148, 98);
                cuffPath.bezierCurveTo(144, 90, 142, 86, 146, 84);
                cuffPath.closePath();

                paintHandDrawnForm(c, cuffPath, {
                    baseColor: '#f0cbbd',
                    shadowColor: 'rgba(130, 52, 52, 0.4)',
                    outlineWidth: 3.4
                });
            });
        }


        /**
         * ============================================================================
         * 7. BIRD FEATHERS — drawBirdFeathers(ctx, x, y, size)
         * ============================================================================
         * A bundled trio of desert raptor/owl feathers tied with a rawhide cord,
         * showing central hollow quills (rachis), split vane notches, banded brown/cream
         * plumage, and warm golden-ochre tips.
         */
        function drawBirdFeathers(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                // Reusable single-feather painter with custom angle, scale, and palette
                const drawSingleFeather = (opts) => {
                    const {
                        cx, cy, angle, scaleX, scaleY,
                        mainColor, tipColor, bandColor, notchSide
                    } = opts;

                    c.save();
                    c.translate(cx, cy);
                    c.rotate(angle);
                    c.scale(scaleX, scaleY);

                    // Feather Vane Silhouette (with natural split notch)
                    const vane = new Path2D();
                    vane.moveTo(0, 62); // Base of vane
                    // Left vane edge
                    vane.bezierCurveTo(-24, 42, -32, -10, -22, -62);
                    if (notchSide === 'left') {
                        vane.lineTo(-10, -54);
                        vane.lineTo(-19, -70);
                    }
                    vane.bezierCurveTo(-14, -96, -6, -112, 0, -118); // Rounded tip
                    // Right vane edge
                    vane.bezierCurveTo(8, -110, 18, -90, 22, -58);
                    if (notchSide === 'right') {
                        vane.lineTo(11, -50);
                        vane.lineTo(21, -66);
                    }
                    vane.bezierCurveTo(28, -16, 22, 38, 0, 62);
                    vane.closePath();

                    paintHandDrawnForm(c, vane, {
                        baseColor: mainColor,
                        shadowColor: 'rgba(54, 34, 16, 0.42)',
                        highlightColor: '#fff3d6',
                        shadowOffset: [6, 6],
                        highlightOffset: [-5, -5],
                        outlineWidth: 4.0,
                        interiorFn: (ic) => {
                            // Golden/cream upper plumage tip wash
                            ic.fillStyle = tipColor;
                            ic.beginPath();
                            ic.ellipse(0, -86, 24, 36, 0, 0, Math.PI * 2);
                            ic.fill();

                            // Raptor barring stripes across vane
                            ic.fillStyle = bandColor;
                            [-68, -36, -4, 26].forEach((by, idx) => {
                                ic.beginPath();
                                ic.moveTo(-28, by);
                                ic.quadraticCurveTo(0, by - 7, 28, by);
                                ic.lineTo(28, by + 9 - idx * 0.5);
                                ic.quadraticCurveTo(0, by + 2, -28, by + 9 - idx * 0.5);
                                ic.closePath();
                                ic.fill();
                            });

                            // Fine hand-drawn feather barb lines radiating from shaft
                            ic.strokeStyle = 'rgba(36, 22, 12, 0.38)';
                            ic.lineWidth = 1.25;
                            for (let y = -98; y <= 46; y += 9) {
                                ic.beginPath();
                                ic.moveTo(0, y);
                                ic.lineTo(-22, y - 10);
                                ic.moveTo(0, y);
                                ic.lineTo(22, y - 10);
                                ic.stroke();
                            }

                            // Fluffy white/cream downy plumes at base of vane
                            ic.fillStyle = '#f7edd9';
                            ic.beginPath();
                            ic.ellipse(0, 52, 14, 14, 0, 0, Math.PI * 2);
                            ic.fill();
                        }
                    });

                    // Central Hollow Quill Shaft (Calamus & Rachis)
                    const shaft = new Path2D();
                    shaft.moveTo(-2.5, 92);
                    shaft.lineTo(-1.8, 30);
                    shaft.lineTo(-0.7, -106);
                    shaft.lineTo(0.7, -106);
                    shaft.lineTo(1.8, 30);
                    shaft.lineTo(2.5, 92);
                    shaft.closePath();

                    c.fillStyle = '#f7ebd2';
                    c.fill(shaft);
                    inkStroke(c, shaft, 2.2, INK_COLOR);

                    c.restore();
                };

                // Back-left golden-cream secondary feather
                drawSingleFeather({
                    cx: 96, cy: 132, angle: -0.36, scaleX: 0.86, scaleY: 0.88,
                    mainColor: '#cfa363',
                    tipColor: '#f5dfa6',
                    bandColor: 'rgba(94, 58, 28, 0.45)',
                    notchSide: 'left'
                });

                // Back-right warm umber feather
                drawSingleFeather({
                    cx: 152, cy: 136, angle: 0.44, scaleX: 0.84, scaleY: 0.86,
                    mainColor: '#9e6b3b',
                    tipColor: '#e3be7d',
                    bandColor: 'rgba(56, 32, 14, 0.5)',
                    notchSide: 'right'
                });

                // Foreground primary large desert hawk feather
                drawSingleFeather({
                    cx: 124, cy: 124, angle: 0.06, scaleX: 1.0, scaleY: 1.02,
                    mainColor: '#ba8449',
                    tipColor: '#fae6b4',
                    bandColor: 'rgba(74, 42, 18, 0.52)',
                    notchSide: 'right'
                });

                // Leather cord wrap binding the three quills together at the base
                const knotWrap = new Path2D();
                knotWrap.moveTo(106, 174);
                knotWrap.quadraticCurveTo(122, 170, 138, 176);
                knotWrap.lineTo(136, 188);
                knotWrap.quadraticCurveTo(122, 182, 105, 186);
                knotWrap.closePath();

                paintHandDrawnForm(c, knotWrap, {
                    baseColor: '#6e3d20',
                    shadowColor: 'rgba(28, 14, 6, 0.55)',
                    highlightColor: '#a8673e',
                    outlineWidth: 3.4,
                    interiorFn: (ic) => {
                        ic.strokeStyle = INK_COLOR;
                        ic.lineWidth = 2.0;
                        ic.beginPath();
                        ic.moveTo(106, 180);
                        ic.quadraticCurveTo(122, 176, 137, 182);
                        ic.stroke();
                    }
                });
            });
        }


        /**
         * ============================================================================
         * 8. HEALTH ORB — drawHealthOrb(ctx, x, y, size)
         * ============================================================================
         * Signature desert survival restorative relic:
         * - Thick, unmistakable bright-yellow spherical outer bezel
         * - Crisp black hand-drawn pencil outlines separating all color zones
         * - Vibrant ruby-red spherical interior
         * - Rich rose-pink crescent highlights & specular glass reflections
         * - Bold, hand-illustrated central heart emblem
         */
        function drawHealthOrb(ctx, x, y, size) {
            withArtboard(ctx, x, y, size, (c) => {
                const cx = 128;
                const cy = 128;
                const outerR = 82; // Slightly adjusted to guarantee full bezel and heart visibility
                const innerR = 64;

                // 1. OUTER BRIGHT YELLOW SPHERICAL BORDER / CASING
                const outerSphere = new Path2D();
                outerSphere.arc(cx, cy, outerR, 0, Math.PI * 2);

                paintHandDrawnForm(c, outerSphere, {
                    baseColor: '#ffd41f',
                    shadowColor: 'rgba(184, 110, 0, 0.55)',
                    highlightColor: '#fff599',
                    shadowOffset: [10, 12],
                    highlightOffset: [-10, -10],
                    outlineWidth: 5.2,
                    interiorFn: (ic) => {
                        // Warm golden-amber lower crescent on the yellow rim
                        ic.fillStyle = '#f29f05';
                        ic.beginPath();
                        ic.arc(cx + 8, cy + 10, outerR, 0, Math.PI * 2);
                        ic.arc(cx - 6, cy - 8, outerR - 8, 0, Math.PI * 2, true);
                        ic.fill();

                        // Bright lemon-yellow top-left rim sheen
                        ic.strokeStyle = '#fff9b8';
                        ic.lineWidth = 5.5;
                        ic.beginPath();
                        ic.arc(cx, cy, outerR - 8, Math.PI * 1.12, Math.PI * 1.62);
                        ic.stroke();

                        // Cardinal sun-notch ticks etched into the yellow bezel
                        ic.strokeStyle = INK_COLOR;
                        ic.lineWidth = 3.0;
                        [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((ang) => {
                            ic.beginPath();
                            ic.moveTo(cx + Math.cos(ang) * (innerR + 1), cy + Math.sin(ang) * (innerR + 1));
                            ic.lineTo(cx + Math.cos(ang) * (outerR - 6), cy + Math.sin(ang) * (outerR - 6));
                            ic.stroke();
                        });
                    }
                });

                // 2. STRONG VIBRANT RED CENTRAL SPHERE
                const redCore = new Path2D();
                redCore.arc(cx, cy, innerR, 0, Math.PI * 2);

                paintHandDrawnForm(c, redCore, {
                    baseColor: '#e61c2e',
                    shadowColor: 'rgba(115, 6, 22, 0.62)',
                    highlightColor: '#ff5266',
                    shadowOffset: [12, 14],
                    highlightOffset: [-8, -8],
                    outlineWidth: 4.8,
                    interiorFn: (ic) => {
                        // Deep crimson lower-right spherical curvature shadow
                        ic.fillStyle = '#9e0b1c';
                        ic.beginPath();
                        ic.arc(cx + 12, cy + 14, innerR, 0, Math.PI * 2);
                        ic.arc(cx - 10, cy - 12, innerR - 8, 0, Math.PI * 2, true);
                        ic.fill();

                        // Rich Pink upper-left spherical crescent & inner glow
                        ic.fillStyle = '#ff6b8b';
                        ic.beginPath();
                        ic.ellipse(cx - 18, cy - 20, 38, 30, -0.65, 0, Math.PI * 2);
                        ic.fill();

                        // Soft rose-pink rim bounce light at bottom-right
                        ic.strokeStyle = '#ff7597';
                        ic.lineWidth = 4.5;
                        ic.beginPath();
                        ic.arc(cx, cy, innerR - 8, Math.PI * 0.14, Math.PI * 0.44);
                        ic.stroke();

                        // Subtle hand-drawn cross-hatch shadow in deep red zone
                        drawHatching(ic, cx + 30, cy + 30, 32, 22, -40, 6, 'rgba(55, 2, 10, 0.35)');
                    }
                });

                // 3. BOLD CENTRAL HAND-DRAWN HEART EMBLEM (scaled inside to stay fully visible)
                const heartPath = new Path2D();
                const hScale = 0.82; // Ensure complete heart shape fits perfectly without edge cutoff
                heartPath.moveTo(cx, cy + 32 * hScale);
                // Left lobe
                heartPath.bezierCurveTo(cx - 18 * hScale, cy + 20 * hScale, cx - 40 * hScale, cy - 2 * hScale, cx - 40 * hScale, cy - 18 * hScale);
                heartPath.bezierCurveTo(cx - 40 * hScale, cy - 34 * hScale, cx - 24 * hScale, cy - 42 * hScale, cx - 10 * hScale, cy - 32 * hScale);
                heartPath.bezierCurveTo(cx - 4 * hScale, cy - 27 * hScale, cx - 2 * hScale, cy - 20 * hScale, cx, cy - 16 * hScale);
                // Right lobe
                heartPath.bezierCurveTo(cx + 2 * hScale, cy - 20 * hScale, cx + 4 * hScale, cy - 27 * hScale, cx + 10 * hScale, cy - 32 * hScale);
                heartPath.bezierCurveTo(cx + 24 * hScale, cy - 42 * hScale, cx + 40 * hScale, cy - 34 * hScale, cx + 40 * hScale, cy - 18 * hScale);
                heartPath.bezierCurveTo(cx + 40 * hScale, cy - 2 * hScale, cx + 18 * hScale, cy + 20 * hScale, cx, cy + 32 * hScale);
                heartPath.closePath();

                paintHandDrawnForm(c, heartPath, {
                    baseColor: '#ff7a9c',
                    shadowColor: 'rgba(150, 14, 42, 0.5)',
                    highlightColor: '#ffd1de',
                    shadowOffset: [5, 7],
                    highlightOffset: [-4, -4],
                    outlineWidth: 4.2,
                    interiorFn: (ic) => {
                        // Vibrant rose-red lower heart shading
                        ic.fillStyle = '#e82548';
                        ic.beginPath();
                        ic.moveTo(cx - 36, cy - 4);
                        ic.quadraticCurveTo(cx, cy + 10, cx + 36, cy - 10);
                        ic.lineTo(cx + 38, cy + 32);
                        ic.lineTo(cx - 38, cy + 32);
                        ic.closePath();
                        ic.fill();

                        // Crisp pink-white highlight inside left lobe of heart
                        ic.fillStyle = '#ffe3ec';
                        ic.beginPath();
                        ic.ellipse(cx - 18, cy - 18, 8, 5, -0.55, 0, Math.PI * 2);
                        ic.fill();
                    }
                });

                // 4. POLISHED SPHERICAL GLASS SPECULAR REFLECTIONS
                c.save();
                // Primary curved glass reflection arc (top-left)
                const specArc = new Path2D();
                specArc.moveTo(76, 94);
                specArc.bezierCurveTo(80, 74, 98, 62, 118, 62);
                specArc.bezierCurveTo(122, 62, 122, 70, 116, 72);
                specArc.bezierCurveTo(100, 74, 88, 84, 84, 98);
                specArc.bezierCurveTo(82, 102, 75, 100, 76, 94);
                specArc.closePath();

                c.fillStyle = '#fff5f8';
                c.fill(specArc);
                inkStroke(c, specArc, 2.4, INK_COLOR);

                // Secondary small circular specular dot
                const specDot = new Path2D();
                specDot.arc(73, 112, 4.8, 0, Math.PI * 2);
                c.fillStyle = '#fff5f8';
                c.fill(specDot);
                inkStroke(c, specDot, 2.2, INK_COLOR);
                c.restore();
            });
        }


        /**
         * ============================================================================
         * ITEM REGISTRY & UI ORCHESTRATION
         * ============================================================================
         */
        
const GAME_ICON_DRAW = {
  'health-orb': drawHealthOrb,
  'snake-meat': drawSnakeMeat,
  'snake-skin': drawSnakeSkin,
  'scorpion': drawScorpion,
  'crocodile-meat': drawCrocodileMeat,
  'crocodile-skin': drawCrocodileSkin,
  'bird-meat': drawBirdMeat,
  'bird-feathers': drawBirdFeathers
};
const iconCache = {};
function renderIcon(id, px){
  const fn = GAME_ICON_DRAW[id]; if(!fn) return null;
  const c = document.createElement('canvas'); c.width = c.height = px;
  const ctx = c.getContext('2d');
  const s = px * 0.78;
  // withArtboard ancora no canto superior esquerdo: desloca para centralizar
  fn(ctx, px / 2 - s / 2, px / 2 - s / 2, s);
  return c;
}
window.__gameIcons = {
  has: id => !!GAME_ICON_DRAW[id],
  canvas(id, px = 256){
    const k = id + ':' + px;
    if(!(k in iconCache)) iconCache[k] = renderIcon(id, px);
    return iconCache[k];
  },
  dataURL(id, px = 256){
    const c = this.canvas(id, px); return c ? c.toDataURL('image/png') : null;
  },
  drawTo(id, ctx, x, y, size){
    const c = this.canvas(id, 256); if(c) ctx.drawImage(c, x, y, size, size);
  }
};
})();