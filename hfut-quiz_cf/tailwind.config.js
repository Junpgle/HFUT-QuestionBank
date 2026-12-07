/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            // 系统字体优先：中文界面本就回退到系统字体，去掉外部字体请求也不改变观感。
            fontFamily: {
                sans: [
                    '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"',
                    '"PingFang SC"', '"HarmonyOS Sans SC"', 'MiSans',
                    '"Segoe UI"', '"Microsoft YaHei UI"', '"Microsoft YaHei"', '"Noto Sans SC"',
                    'system-ui', 'sans-serif',
                ],
            },
            // 全站卡片统一圆角；控件沿用 rounded-xl(12) 与 rounded-lg(8)。
            borderRadius: {
                card: '1.25rem',
            },
            boxShadow: {
                card: '0 1px 2px rgb(15 23 42 / 0.05), 0 1px 1px rgb(15 23 42 / 0.03)',
                pop: '0 12px 32px rgb(15 23 42 / 0.14), 0 2px 8px rgb(15 23 42 / 0.06)',
            },
        },
    },
    plugins: [],
}
