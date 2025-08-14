import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let paypalAccessToken = null;

const generateAccessToken = async () => {
  try {
    if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_SECRET) {
      throw new Error(
        "Missing PayPal API credentials. Please set them in your .env file."
      );
    }

    const auth = Buffer.from(
      process.env.PAYPAL_CLIENT_ID + ":" + process.env.PAYPAL_SECRET
    ).toString("base64");

    const response = await fetch(
      "https://api-m.sandbox.paypal.com/v1/oauth2/token",
      {
        method: "POST",
        body: "grant_type=client_credentials",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        `Failed to generate Access Token: ${JSON.stringify(errorData)}`
      );
    }
    
    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error("Failed to generate Access Token:", error);
    return null;
  }
};

const refreshAccessToken = async () => {
  paypalAccessToken = await generateAccessToken();
  if (paypalAccessToken) {
    console.log("Successfully refreshed PayPal Access Token.");
  } else {
    console.error(
      "Could not get an access token. All PayPal API routes will fail."
    );
  }
};

(async () => {
  await refreshAccessToken();
})();

const { PORT = 8888 } = process.env;
const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

app.post("/api/vault/token", async (req, res) => {
  try {
    if (!paypalAccessToken) {
      return res.status(500).send("PayPal access token not available.");
    }

    const vaultResponse = await fetch(
      "https://api-m.sandbox.paypal.com/v3/vault/setup-tokens",
      {
        method: "POST",
        body: JSON.stringify({
          payment_source: {
            card: {},
            verification_method: "SCA_WHEN_REQUIRED",
          },
        }),
        headers: {
          // Use the stored access token for authorization.
          Authorization: `Bearer ${paypalAccessToken}`,
          "PayPal-Request-Id": Date.now(),
          "Content-Type": "application/json",
        },
      }
    );

    const data = await vaultResponse.json();
    res.json(data);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


app.post("/api/vault/payment-token", async (req, res) => {
  try {
   
    if (!paypalAccessToken) {
      return res.status(500).send("PayPal access token not available.");
    }

    const paymentTokenResult = await fetch(
      "https://api-m.sandbox.paypal.com/v3/vault/payment-tokens",
      {
        method: "POST",
        body: JSON.stringify({
          payment_source: {
            token: {
              id: req.body.vaultSetupToken,
              type: "SETUP_TOKEN",
            },
          },
        }),
        headers: {
          // Use the stored access token for authorization.
          Authorization: `Bearer ${paypalAccessToken}`,
          "PayPal-Request-Id": Date.now(),
          "Content-Type": "application/json",
        },
      }
    );

    const data = await paymentTokenResult.json();
    const paymentMethodToken = data.id;
    const customerId = data.customer.id;
    await save(paymentMethodToken, customerId);
    res.json(data);
  } catch (err) {
    res.status(500).send(err.message);
  }
});


const save = async function (paymentMethodToken, customerId) {
  console.log(`Saving token ${paymentMethodToken} for customer ${customerId}`);
};

app.get("/", (req, res) => {
  res.render("index", { clientId: process.env.PAYPAL_CLIENT_ID });
});

app.listen(PORT, () => {
  console.log(`Server listening at http://localhost:${PORT}/`);
});
