/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: "#fbbf24", // Amber/Yellow 400
                    dark: "#f59e0b",    // Amber 500
                    light: "#fcd34d",   // Amber 300
                    soft: "#451a03"     // Amber 950
                },
                accent: {
                    violet: "#a78bfa",  // Violet 400
                    fuchsia: "#e879f9", // Fuchsia 400
                    gold: "#fbbf24",    // Amber 400
                    rose: "#fb7185",    // Rose 400
                    amber: "#fbbf24"    // Amber 400
                },
                surface: {
                    DEFAULT: "#000000", // Pure Black
                    subtle: "#0a0a0a",  // Almost Black
                    glass: "rgba(0, 0, 0, 0.8)" // Black Glass
                },
                background: "#000000" // Pure Black
            },
            boxShadow: {
                'premium': '0 4px 20px -2px rgba(0, 0, 0, 0.05), 0 2px 10px -2px rgba(0, 0, 0, 0.02)',
                'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
            },
            backdropBlur: {
                'xs': '2px',
            },
            animation: {
                blob: "blob 7s infinite",
            },
            keyframes: {
                blob: {
                    "0%": {
                        transform: "translate(0px, 0px) scale(1)",
                    },
                    "33%": {
                        transform: "translate(30px, -50px) scale(1.1)",
                    },
                    "66%": {
                        transform: "translate(-20px, 20px) scale(0.9)",
                    },
                    "100%": {
                        transform: "translate(0px, 0px) scale(1)",
                    },
                },
            },
        },
    },
    plugins: [],
}
