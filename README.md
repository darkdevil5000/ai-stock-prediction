# AI Stock Market Prediction App

A full-stack application for AI-powered stock market predictions with user authentication.

## Features

- **Stock Prediction Dashboard**: Real-time stock analysis with AI predictions
- **User Authentication**: Secure login/signup with OTP verification via email
- **Beautiful UI**: Modern, responsive design with dark theme
- **FastAPI Backend**: High-performance Python backend with automatic API docs
- **React Frontend**: TypeScript-based frontend with Vite for fast development

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: FastAPI + Python
- **Data Source**: Yahoo Finance (yfinance)
- **Email Service**: EmailJS (free tier)
- **Charts**: Recharts
- **Styling**: CSS with modern gradients and glassmorphism

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
python main.py
```

The backend will run on `http://localhost:8000`

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will run on `http://localhost:5173`

### 3. EmailJS Configuration

1. Sign up for a free account at [EmailJS](https://www.emailjs.com/)
2. Create an email service (Gmail, Outlook, etc.)
3. Create an email template for OTP with this format:
   - Subject: `Your OTP Code`
   - Body: `Your verification code is: {{otp_code}}`
4. Create a `frontend/.env` file and add your EmailJS credentials:
   ```env
   VITE_EMAILJS_SERVICE_ID=your_service_id
   VITE_EMAILJS_TEMPLATE_ID=your_template_id
   VITE_EMAILJS_PUBLIC_KEY=your_public_key
   ```
   Then restart the Vite dev server.

## Usage

1. **Signup/Login**: Users must authenticate before accessing the dashboard
2. **OTP Verification**: Email-based OTP for secure account creation/verification
3. **Stock Analysis**: Select from popular tickers (AAPL, MSFT, GOOGL, AMZN, NVDA)
4. **Predictions**: View AI-generated predictions with confidence scores
5. **Charts**: Interactive price history charts

## API Endpoints

- `GET /api/summary?ticker={symbol}` - Get stock summary data
- `GET /api/prediction?ticker={symbol}` - Get AI prediction data
- `GET /docs` - FastAPI automatic documentation

## Authentication Flow

1. User enters email/name for signup or email for login
2. OTP is sent to email via EmailJS
3. User enters OTP to verify and gain access
4. Authentication state is persisted in localStorage
5. Dashboard becomes accessible after successful authentication

## Development

- **Frontend**: Hot reload with Vite
- **Backend**: Auto-reload with FastAPI
- **Type Safety**: Full TypeScript coverage
- **Error Handling**: Comprehensive error boundaries and retry logic

## Deployment

The app can be deployed to:
- **Frontend**: Vercel, Netlify, or any static hosting
- **Backend**: Heroku, Railway, or any Python hosting service
- **Database**: Add PostgreSQL/MySQL for production user storage

## License

MIT License - feel free to use and modify!