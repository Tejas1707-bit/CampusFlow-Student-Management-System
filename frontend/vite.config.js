
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
    plugins: [react()],

    server: {
        proxy: {
            "/students": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/auth": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/attendance": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/marks": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/timetable": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/reports": {
                target: "http://localhost:3000",
                changeOrigin: true
            }
        }
    }
})
