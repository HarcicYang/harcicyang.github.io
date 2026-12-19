        (function() {
            var stage = document.getElementById("hubStage");
            var rail = document.getElementById("hubRail");
            var panels = Array.prototype.slice.call(document.querySelectorAll(".hub-panel:not([hidden])"));
            var tabs = Array.prototype.slice.call(document.querySelectorAll(".hub-tab:not([hidden])"));
            var cardsByPanel = panels.map(function(panel) {
                return Array.prototype.slice.call(panel.querySelectorAll(".module-card"));
            });
            var dotsByPanel = panels.map(function(panel) {
                return Array.prototype.slice.call(panel.querySelectorAll(".module-dot"));
            });
            var countEl = document.getElementById("hubCount");
            var secretTab = document.getElementById("hubSecretTab");
            var secretPanel = document.getElementById("secretPanel");
            var secretEmber = document.getElementById("hubSecretEmber");
            var currentSection = 1;
            var currentModule = 0;
            var wheelAccumX = 0;
            var wheelAccumY = 0;
            var scrollQueued = false;
            var wheelAxis = null;
            var lastWheelEventAt = 0;
            var lastWheelSampleAt = 0;
            var secretRevealed = false;
            var secretAttempts = 0;
            var secretLastAttemptAt = 0;
            var secretResetTimer = 0;
            var secretEmberTimer = 0;
            var secretWheelTimer = 0;
            var secretTabTimer = 0;
            var boundaryTouchStart = null;

            function clamp(value, min, max) {
                return Math.max(min, Math.min(max, value));
            }
            function viewportCenterY() {
                var viewport = window.visualViewport;
                return viewport ? viewport.offsetTop + viewport.height / 2 : window.innerHeight / 2;
            }
            function focusElementForCard(card) {
                return card && card.classList.contains("module-group")
                    ? card.querySelector(".module-group-head") || card
                    : card;
            }
            function setGroupExpanded(group, expanded) {
                if (!group) return;
                var toggle = group.querySelector(".module-group-toggle");
                var content = group.querySelector(".module-group-panel");
                if (!toggle || !content) return;
                if (!expanded && content.contains(document.activeElement)) toggle.focus();
                group.classList.toggle("is-expanded", expanded);
                toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
                toggle.setAttribute("aria-label", (expanded ? "收起" : "展开") + " " + (group.dataset.groupLabel || "更多入口"));
                content.setAttribute("aria-hidden", expanded ? "false" : "true");
                if (expanded) content.removeAttribute("inert");
                else content.setAttribute("inert", "");
            }
            function pad(value) {
                return value < 10 ? "0" + value : String(value);
            }
            function resetSecretAttempts() {
                secretAttempts = 0;
                secretLastAttemptAt = 0;
                clearTimeout(secretResetTimer);
                clearTimeout(secretEmberTimer);
                secretResetTimer = 0;
                secretEmberTimer = 0;
                if (secretEmber) {
                    secretEmber.classList.remove("is-lit");
                    secretEmber.hidden = true;
                }
            }
            function flashSecretEmber() {
                if (!secretEmber || secretRevealed) return;
                clearTimeout(secretEmberTimer);
                secretEmber.hidden = false;
                secretEmber.classList.remove("is-lit");
                void secretEmber.offsetWidth;
                secretEmber.classList.add("is-lit");
                secretEmberTimer = setTimeout(function() {
                    secretEmber.classList.remove("is-lit");
                    secretEmber.hidden = true;
                    secretEmberTimer = 0;
                }, 1200);
            }
            function revealSecretEntry(animate) {
                if (secretRevealed || !secretTab || !secretPanel) return;
                secretRevealed = true;
                clearTimeout(secretWheelTimer);
                clearTimeout(secretTabTimer);
                resetSecretAttempts();
                secretTab.hidden = false;
                secretPanel.hidden = false;
                panels.push(secretPanel);
                tabs.push(secretTab);
                cardsByPanel.push(Array.prototype.slice.call(secretPanel.querySelectorAll(".module-card")));
                dotsByPanel.push(Array.prototype.slice.call(secretPanel.querySelectorAll(".module-dot")));
                secretTab.addEventListener("click", function() {
                    goToSection(tabs.length - 1, true);
                });
                refreshState();
                if (animate) {
                    secretTab.classList.add("is-revealing");
                    secretTabTimer = setTimeout(function() {
                        secretTab.classList.remove("is-revealing");
                        secretTabTimer = 0;
                    }, 820);
                    requestAnimationFrame(function() {
                        secretTab.scrollIntoView({ behavior: "smooth", inline: "end", block: "nearest" });
                    });
                }
            }
            function atSectionBoundary() {
                return currentSection === panels.length - 1;
            }
            function atModuleBoundary() {
                var lastModule = Math.max(1, cardsByPanel[currentSection].length) - 1;
                return atSectionBoundary() && currentModule >= lastModule;
            }
            function registerBoundaryAttempt(requireLastModule) {
                if (secretRevealed) return;
                if (requireLastModule ? !atModuleBoundary() : !atSectionBoundary()) return;
                var now = Date.now();
                if (secretLastAttemptAt && now - secretLastAttemptAt > 4200) resetSecretAttempts();
                secretAttempts += 1;
                secretLastAttemptAt = now;
                clearTimeout(secretResetTimer);
                if (secretAttempts === 2) flashSecretEmber();
                if (secretAttempts >= 3) {
                    revealSecretEntry(true);
                    return;
                }
                secretResetTimer = setTimeout(resetSecretAttempts, 4500);
            }
            function queueWheelBoundaryAttempt(requireLastModule) {
                if (secretRevealed) return;
                clearTimeout(secretWheelTimer);
                secretWheelTimer = setTimeout(function() {
                    secretWheelTimer = 0;
                    registerBoundaryAttempt(requireLastModule);
                }, 320);
            }
            function normalizeWheelDelta(value, mode) {
                if (mode === 1) return value * 16;
                if (mode === 2) return value * Math.max(1, stage.clientHeight);
                return value;
            }
            function wheelFastFactor() {
                var now = performance.now();
                var dt = Math.max(1, now - (lastWheelSampleAt || now));
                lastWheelSampleAt = now;
                var hurry = clamp(1 - (dt - 20) / 180, 0.25, 1);
                return 1 - hurry * 0.5;
            }
            // Move on the first frame so the scroll matches the immediate selection update.
            function easeOutQuart(t) {
                return 1 - Math.pow(1 - t, 4);
            }

            function scrollDuration(distance, fast) {
                var duration = Math.max(360, Math.min(760, Math.abs(distance) * 0.55));
                if (fast) duration = Math.max(170, Math.min(440, duration * fast));
                return duration;
            }

            function animateScrollTo(scroller, targetLeft, targetTop, duration) {
                if (scroller.__scrollRaf) cancelAnimationFrame(scroller.__scrollRaf);
                var fromLeft = scroller.scrollLeft;
                var fromTop = scroller.scrollTop;
                var deltaLeft = targetLeft === null ? 0 : targetLeft - fromLeft;
                var deltaTop = targetTop === null ? 0 : targetTop - fromTop;
                var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

                function settle() {
                    if (targetLeft !== null) scroller.scrollLeft = targetLeft;
                    if (targetTop !== null) scroller.scrollTop = targetTop;
                    scroller.__scrollRaf = 0;
                    scroller.__scrollAnimating = false;
                    updateFocusFromScroll();
                }

                if (reduced) {
                    settle();
                    return;
                }

                scroller.__scrollAnimating = true;
                var start = performance.now();
                function frame(now) {
                    var progress = clamp((now - start) / duration, 0, 1);
                    var eased = easeOutQuart(progress);
                    if (targetLeft !== null) scroller.scrollLeft = fromLeft + deltaLeft * eased;
                    if (targetTop !== null) scroller.scrollTop = fromTop + deltaTop * eased;
                    if (progress < 1) {
                        scroller.__scrollRaf = requestAnimationFrame(frame);
                    } else {
                        settle();
                    }
                }
                scroller.__scrollRaf = requestAnimationFrame(frame);
            }

            function refreshState() {
                var moduleCount = Math.max(1, cardsByPanel[currentSection].length);
                currentModule = clamp(currentModule, 0, moduleCount - 1);
                tabs.forEach(function(tab, i) {
                    var isCurrent = i === currentSection;
                    tab.classList.toggle("is-active", isCurrent);
                    if (isCurrent) {
                        tab.setAttribute("aria-current", "true");
                    } else {
                        tab.removeAttribute("aria-current");
                    }
                });
                panels.forEach(function(panel, i) {
                    panel.classList.toggle("is-current", i === currentSection);
                });
                if (countEl) {
                    var tab = tabs[currentSection];
                    var number = tab && tab.dataset && tab.dataset.number !== undefined
                        ? parseInt(tab.dataset.number, 10)
                        : currentSection;
                    countEl.textContent = pad(number) + " / " + pad(Math.max(1, panels.length - 1));
                }
                panels.forEach(function(panel, si) {
                    cardsByPanel[si].forEach(function(card, mi) {
                        card.classList.toggle("is-active", si === currentSection && mi === currentModule);
                    });
                    dotsByPanel[si].forEach(function(dot, mi) {
                        dot.classList.toggle("is-active", si === currentSection && mi === currentModule);
                    });
                });
                var tab = tabs[currentSection];
                if (tab) tab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
            }

            function focusTarget() {
                var card = cardsByPanel[currentSection][currentModule];
                var focusElement = focusElementForCard(card) || panels[currentSection];
                if (!focusElement) return null;
                var rect = focusElement.getBoundingClientRect();
                var stageRect = stage.getBoundingClientRect();
                return {
                    left: clamp(
                        stage.scrollLeft + rect.left - stageRect.left + rect.width / 2 - stage.clientWidth / 2,
                        0,
                        Math.max(0, stage.scrollWidth - stage.clientWidth)
                    ),
                    top: clamp(
                        stage.scrollTop + rect.top + rect.height / 2 - viewportCenterY(),
                        0,
                        Math.max(0, stage.scrollHeight - stage.clientHeight)
                    )
                };
            }

            function scrollToFocus(animate, fast) {
                var target = focusTarget();
                if (!target) return;
                if (animate) {
                    var distance = Math.max(Math.abs(target.left - stage.scrollLeft), Math.abs(target.top - stage.scrollTop));
                    animateScrollTo(stage, target.left, target.top, scrollDuration(distance, fast));
                } else {
                    stage.scrollLeft = target.left;
                    stage.scrollTop = target.top;
                    updateFocusFromScroll();
                }
            }

            function goToSection(index, animate, fast) {
                index = clamp(index, 0, panels.length - 1);
                if (index !== currentSection) currentModule = 0;
                currentSection = index;
                refreshState();
                scrollToFocus(animate, fast);
            }

            function goToModule(index, animate, fast) {
                var moduleCount = Math.max(1, cardsByPanel[currentSection].length);
                currentModule = clamp(index, 0, moduleCount - 1);
                refreshState();
                scrollToFocus(animate, fast);
            }

            function goToModuleAcross(index, animate) {
                var moduleCount = Math.max(1, cardsByPanel[currentSection].length);
                if (index >= moduleCount) {
                    var targetSection = currentSection + 1;
                    if (targetSection >= panels.length) return;
                    currentSection = targetSection;
                    currentModule = 0;
                    refreshState();
                    scrollToFocus(animate);
                    return;
                }
                if (index < 0) {
                    var targetSection = currentSection - 1;
                    if (targetSection < 0) return;
                    currentSection = targetSection;
                    currentModule = Math.max(0, cardsByPanel[targetSection].length - 1);
                    refreshState();
                    scrollToFocus(animate);
                    return;
                }
                goToModule(index, animate);
            }

            function openActiveModule() {
                var card = cardsByPanel[currentSection][currentModule];
                if (card && card.classList.contains("module-group")) {
                    setGroupExpanded(card, !card.classList.contains("is-expanded"));
                    requestAnimationFrame(function() { scrollToFocus(true); });
                    return;
                }
                if (card && card.href) window.location.href = card.href;
            }

            function updateFocusFromScroll() {
                if (stage.__scrollAnimating) return;
                var stageRect = stage.getBoundingClientRect();
                var centerX = stageRect.left + stage.clientWidth / 2;
                var centerY = viewportCenterY();
                var bestSection = currentSection;
                var bestModule = currentModule;
                var bestDistance = Infinity;
                panels.forEach(function(panel, si) {
                    var focusElements = cardsByPanel[si].length ? cardsByPanel[si] : [panel];
                    focusElements.forEach(function(element, mi) {
                        var rect = focusElementForCard(element).getBoundingClientRect();
                        var dx = rect.left + rect.width / 2 - centerX;
                        var dy = rect.top + rect.height / 2 - centerY;
                        var distance = Math.sqrt(dx * dx + dy * dy);
                        if (distance < bestDistance) {
                            bestDistance = distance;
                            bestSection = si;
                            bestModule = mi;
                        }
                    });
                });
                currentSection = bestSection;
                currentModule = bestModule;
                refreshState();
            }

            tabs.forEach(function(tab, index) {
                tab.addEventListener("click", function() {
                    goToSection(index, true);
                });
            });

            dotsByPanel.forEach(function(dots, si) {
                dots.forEach(function(dot, mi) {
                    dot.addEventListener("click", function() {
                        currentSection = si;
                        goToModule(mi, true);
                    });
                });
            });

            panels.forEach(function(panel, si) {
                Array.prototype.slice.call(panel.querySelectorAll(".module-group-toggle")).forEach(function(toggle) {
                    toggle.addEventListener("click", function() {
                        var group = toggle.closest(".module-group");
                        var moduleIndex = cardsByPanel[si].indexOf(group);
                        if (moduleIndex < 0) return;
                        currentSection = si;
                        currentModule = moduleIndex;
                        refreshState();
                        setGroupExpanded(group, !group.classList.contains("is-expanded"));
                        requestAnimationFrame(function() { scrollToFocus(true); });
                    });
                });
            });

            stage.addEventListener("scroll", function() {
                if (stage.__scrollAnimating || scrollQueued) return;
                scrollQueued = true;
                requestAnimationFrame(function() {
                    scrollQueued = false;
                    if (stage.__scrollAnimating) return;
                    updateFocusFromScroll();
                });
            }, { passive: true });

            stage.addEventListener("wheel", function(e) {
                if (e.ctrlKey || e.metaKey || e.altKey) return;
                e.preventDefault();
                var nx = normalizeWheelDelta(e.deltaX, e.deltaMode);
                var ny = normalizeWheelDelta(e.deltaY, e.deltaMode);
                if (e.shiftKey && Math.abs(ny) > Math.abs(nx)) {
                    nx = ny;
                    ny = 0;
                }
                if (!nx && !ny) return;

                var now = performance.now();
                var axis = Math.abs(nx) >= Math.abs(ny) ? "x" : "y";
                if (wheelAxis && now - lastWheelEventAt < 150) axis = wheelAxis;
                lastWheelEventAt = now;
                var fast = wheelFastFactor();
                var threshold = 18;

                if (axis === "x" && nx !== 0) {
                    if (wheelAccumX !== 0 && (wheelAccumX > 0) !== (nx > 0)) wheelAccumX = 0;
                    wheelAccumX += nx;
                    if (Math.abs(wheelAccumX) < threshold) return;
                    var dirX = wheelAccumX > 0 ? 1 : -1;
                    var targetSection = currentSection + dirX;
                    wheelAccumX = 0;
                    wheelAccumY = 0;
                    wheelAxis = "x";
                    if (targetSection >= panels.length) {
                        if (dirX > 0 && atSectionBoundary()) queueWheelBoundaryAttempt(false);
                        return;
                    }
                    if (targetSection < 0) return;
                    goToSection(targetSection, true, fast);
                    return;
                }

                if (ny !== 0) {
                    if (wheelAccumY !== 0 && (wheelAccumY > 0) !== (ny > 0)) wheelAccumY = 0;
                    wheelAccumY += ny;
                    if (Math.abs(wheelAccumY) < threshold) return;
                    var dirY = wheelAccumY > 0 ? 1 : -1;
                    var nextModule = currentModule + dirY;
                    var moduleCount = Math.max(1, cardsByPanel[currentSection].length);
                    wheelAccumX = 0;
                    wheelAccumY = 0;
                    wheelAxis = "y";
                    if (nextModule >= 0 && nextModule < moduleCount) {
                        goToModule(nextModule, true, fast);
                    } else if (dirY > 0 && currentSection < panels.length - 1) {
                        goToSection(currentSection + 1, true, fast);
                    } else if (dirY < 0 && currentSection > 0) {
                        goToSection(currentSection - 1, true, fast);
                    } else if (dirY > 0 && atModuleBoundary()) {
                        queueWheelBoundaryAttempt(true);
                    }
                }
            }, { passive: false });

            stage.addEventListener("touchstart", function(e) {
                boundaryTouchStart = null;
                if (secretRevealed || e.touches.length !== 1) return;
                var maxLeft = stage.scrollWidth - stage.clientWidth;
                var edgeTolerance = Math.max(40, stage.clientWidth * 0.08);
                var atRightEdge = stage.scrollLeft >= maxLeft - edgeTolerance;
                if (!atRightEdge || !atSectionBoundary()) return;
                boundaryTouchStart = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY
                };
            }, { passive: true });

            stage.addEventListener("touchend", function(e) {
                if (!boundaryTouchStart || !e.changedTouches.length) return;
                var dx = e.changedTouches[0].clientX - boundaryTouchStart.x;
                var dy = e.changedTouches[0].clientY - boundaryTouchStart.y;
                boundaryTouchStart = null;
                if (dx < -45 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                    registerBoundaryAttempt(false);
                }
            }, { passive: true });

            stage.addEventListener("touchcancel", function() {
                boundaryTouchStart = null;
            }, { passive: true });

            document.addEventListener("keydown", function(e) {
                if (e.ctrlKey || e.metaKey || e.altKey) {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Home") {
                        e.preventDefault();
                        goToSection(0, true);
                    } else if ((e.ctrlKey || e.metaKey) && e.key === "End") {
                        e.preventDefault();
                        goToSection(panels.length - 1, true);
                    }
                    return;
                }

                var target = e.target;
                if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
                    return;
                }

                var interactive = target && target.closest && target.closest("a, button, [role='button']");
                var onStage = target === stage || (stage && stage.contains && stage.contains(target));

                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                    if (!onStage) return;
                    e.preventDefault();
                    if (e.key === "ArrowRight" && atSectionBoundary()) {
                        if (!e.repeat) registerBoundaryAttempt(false);
                        return;
                    }
                    goToSection(currentSection + (e.key === "ArrowRight" ? 1 : -1), true);
                    return;
                }
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                    if (!onStage) return;
                    e.preventDefault();
                    if (e.key === "ArrowDown" && atModuleBoundary()) {
                        if (!e.repeat) registerBoundaryAttempt(true);
                        return;
                    }
                    goToModuleAcross(currentModule + (e.key === "ArrowDown" ? 1 : -1), true);
                    return;
                }
                if (e.key === "Home") {
                    e.preventDefault();
                    goToModule(0, true);
                    return;
                }
                if (e.key === "End") {
                    e.preventDefault();
                    goToModule(cardsByPanel[currentSection].length - 1, true);
                    return;
                }
                if (e.key === "PageUp" || e.key === "PageDown") {
                    if (!onStage) return;
                    e.preventDefault();
                    goToSection(currentSection + (e.key === "PageDown" ? 1 : -1), true);
                    return;
                }
                if (e.key === "Enter" || e.key === " ") {
                    if (interactive) return;
                    e.preventDefault();
                    openActiveModule();
                    return;
                }
                if (/^[1-9]$/.test(e.key)) {
                    var moduleIndex = Number(e.key) - 1;
                    if (moduleIndex < cardsByPanel[currentSection].length) {
                        e.preventDefault();
                        goToModule(moduleIndex, true);
                    }
                }
            });

            window.addEventListener("resize", function() {
                requestAnimationFrame(function() {
                    scrollToFocus(false);
                });
            });
            if (window.visualViewport) {
                window.visualViewport.addEventListener("resize", function() {
                    requestAnimationFrame(function() {
                        scrollToFocus(false);
                    });
                });
            }
            window.addEventListener("load", function() {
                refreshState();
                scrollToFocus(false);
            });
        })();
