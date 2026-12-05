(() => {
  'use strict';
  const slider = document.querySelector('#comparison-range'),
    frame = document.querySelector('#sofa-comparison');
  function updateComparison() {
    const value = Number(slider.value);
    frame.style.setProperty('--split', `${value}%`);
    slider.setAttribute(
      'aria-valuetext',
      `${value}% sem VivaLimpo e ${100 - value}% com VivaLimpo`,
    );
  }
  slider.addEventListener('input', updateComparison);
  updateComparison();

  slider.addEventListener('pointerdown', (e) => {
    slider.setPointerCapture(e.pointerId);
    setPointer(e);
  });
  slider.addEventListener('pointermove', (e) => {
    if (slider.hasPointerCapture(e.pointerId)) setPointer(e);
  });
  function setPointer(e) {
    const box = slider.getBoundingClientRect();
    slider.value = Math.round(
      Math.max(0, Math.min(100, ((e.clientX - box.left) / box.width) * 100)),
    );
    updateComparison();
  }
})();
