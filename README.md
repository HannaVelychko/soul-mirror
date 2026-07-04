# 🪞 Soul Mirror

AI-дневник эмоций. Пишешь — получаешь отражение.

## Деплой на Vercel (5 минут)

### 1. Загрузи на GitHub
1. Зайди на [github.com](https://github.com) → New repository → назови `soul-mirror`
2. Загрузи все файлы из этой папки

### 2. Задеплой на Vercel
1. Зайди на [vercel.com](https://vercel.com) → Add New Project
2. Выбери твой репозиторий `soul-mirror`
3. Нажми Deploy (настройки оставь по умолчанию)

### 3. Добавь API ключ
1. В Vercel → Settings → Environment Variables
2. Добавь:
   - Name: `ANTHROPIC_API_KEY`
   - Value: твой ключ с [console.anthropic.com](https://console.anthropic.com)
3. Нажми Save → Redeploy

### Готово!
Vercel даст тебе ссылку вида `soul-mirror-xxx.vercel.app` — открывай на любом устройстве.

## Локальный запуск
```bash
npm install
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local
npm run dev
# Открой http://localhost:3000
```
