# PayMongo QR Checkout Demo

A polished Vite + React demo that creates a PayMongo QR PH payment flow from the browser. When the user clicks the button, the app:

- creates a PayMongo payment intent
- creates a QR PH payment method
- attaches the payment method to the intent
- displays the generated QR code
- polls the payment intent every 5 seconds and shows a success modal when payment is completed

## Features

- modern checkout-style UI
- QR code display for PayMongo payments
- status tracking for the payment flow
- success modal after payment confirmation
- error handling for missing keys or failed API calls

## Prerequisites

- Node.js 18+
- npm
- a PayMongo account with a public key

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root and add your PayMongo public key:
   ```env
   VITE_REACT_PAYMONGO_PUBLICKEY_LIVE=your_public_key_here
   ```

## Run locally

```bash
npm run dev
```

Then open the local Vite URL shown in the terminal.

## Build

```bash
npm run build
```

## Notes

This app is intended for testing the QR PH payment flow with PayMongo. The payment will only work if your PayMongo credentials and environment are configured correctly.
