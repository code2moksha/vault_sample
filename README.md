# PayPal Vault Sample

## Overview

This repository provides a sample code for reproducing issue with payment token creation.

## Prerequisites

- **Node.js** version 18 or higher
- A PayPal Developer Sandbox account

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/code2moksha/vault_sample.git
   cd vault-sample
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Configure environment variables:
   - Copy the example environment file and update it with your PayPal credentials.
     ```bash
     cp .env.example .env
     ```
   - Edit the `.env` file and enter your PayPal client ID and secret.

## Usage

To start the application, run:

```bash
npm start
```
