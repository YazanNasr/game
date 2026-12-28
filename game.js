const canvas = document.getElementById("pitch");
const scene = new PitchScene(canvas);
scene.draw();
window.addEventListener("resize", () => scene.draw());
