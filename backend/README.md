# WhatsApp Number Validator Backend

This is the backend service for validating WhatsApp phone numbers.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. The server will start on `http://localhost:5000`

## API Endpoint

### Validate Phone Number

**Endpoint:** `POST /api/validate`

**Request Body:**
```json
{
    "phoneNumber": "+6281234567890",
    "countryCode": "ID"
}
```

**Response (Success):**
```json
{
    "valid": true,
    "message": "Phone number is valid and potentially a WhatsApp number",
    "formattedNumber": "+6281234567890",
    "countryCode": "ID",
    "country": "Indonesia"
}
```

**Response (Invalid):**
```json
{
    "valid": false,
    "message": "Invalid phone number format",
    "formattedNumber": null
}
```
