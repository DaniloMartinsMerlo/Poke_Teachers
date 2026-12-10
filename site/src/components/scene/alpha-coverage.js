// Materiais com alpha recortado (glTF "MASK", como a tela amarela da cerca):
// com alphaToCoverage a borda recortada fica suave no VR (MSAA), em vez de
// serrilhada e piscando de longe.
AFRAME.registerComponent("alpha-coverage", {
  init() {
    this.onModelLoaded = () => this.el.object3D.traverse((obj) => {
      [].concat(obj.material || []).filter((m) => m.alphaTest > 0).forEach((m) => {
        m.alphaToCoverage = true;
        m.needsUpdate = true;
      });
    });
    this.el.addEventListener("model-loaded", this.onModelLoaded);
  },

  remove() {
    this.el.removeEventListener("model-loaded", this.onModelLoaded);
  },
});
