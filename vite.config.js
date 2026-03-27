import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
    plugins: [react(), tailwindcss()],
    build: {
        rollupOptions: {
            output: {
                manualChunks: function (id) {
                    if (!id.includes("node_modules")) {
                        return;
                    }
                    if (id.includes("@antv/g6") || id.includes("@antv/")) {
                        return "graph-vendor";
                    }
                    if (id.includes("d3") || id.includes("d3-")) {
                        return "d3-vendor";
                    }
                    if (id.includes("gsap")) {
                        return "animation-vendor";
                    }
                    if (id.includes("leaflet") || id.includes("react-leaflet")) {
                        return "map-vendor";
                    }
                    if (id.includes("framer-motion")) {
                        return "animation-vendor";
                    }
                    return "vendor";
                },
            },
        },
    },
});
