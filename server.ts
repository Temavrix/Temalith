import express, {Request, Response} from "express";
//import fetch from "node-fetch";
import cors from "cors";
//import axios from "axios";
//import { createClient } from "redis";
import dotenv from "dotenv";
import { convert } from "html-to-text";
import {
  getGmailService,
  getAuthUrl,
  handleOAuthCallback,
  consumeOAuthState,
} from "./gmail";
import { getAuth } from "firebase-admin/auth";
import { db } from "./firebase";
dotenv.config({ path: "config.env" });
const app = express();

app.use(cors());
app.use(express.json());

async function verifyFirebaseUser(
  req: Request,
  res: Response,
  next: express.NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        error: "Authentication required.",
      });
      return;
    }

    const idToken = authHeader.slice("Bearer ".length);
    const decodedToken = await getAuth().verifyIdToken(idToken);

    (req as Request & { uid: string }).uid = decodedToken.uid;

    next();
  } catch (err) {
    res.status(401).json({
      error: "Invalid authentication token.",
    });
  }
}



//const TIINGO_API_KEY: string = process.env.TIINGO_API_KEY ?? "";
//const redisUrl: string = process.env.REDIS_URL ?? "";
//const newapikey = process.env.GNEWS_API_KEY ?? "";
//
//if (!TIINGO_API_KEY) {
//    throw new Error("Missing TIINGO_API_KEY");
//}
 

//// ===================== NEXAVIEW - REDIS =====================
//// Redis client
//const cli = createClient({
//  url: redisUrl,
//});
//
//cli.on("error", (err: Error) => {
//  console.error("Redis error:", err);
//});
//
//(async (): Promise<void> => {
//  try {
//    await cli.connect();
//    console.log("Redis is connected");
//  } catch (err) {
//    console.error(
//      "ERROR: Redis connection failed:",
//      err instanceof Error ? err.message : err
//    );
//  }
//})();


//// Redis Key Helpers
//const redisStockKey = (symbol: string): string =>
//  `stock:${symbol.toUpperCase()}`;
//
//const redisWeatherKey = (city: string): string =>
//  `weather:${city.toLowerCase()}`;
//
//const redisForecastKey = (city: string): string =>
//  `forecast:${city.toLowerCase()}`;
//
//const redisNewsKey = (
//  country: string,
//  category: string
//): string => `gnews:${country}:${category}`;



//// Fetch from Stock from Tiingo and store in Redis for 2 hours
//async function fetchAndStoreStock(symbol: string): Promise<number | null> {
//  const response = await axios.get(
//    `https://api.tiingo.com/tiingo/daily/${symbol}/prices`,
//    {
//      params: {
//        token: TIINGO_API_KEY,
//        resampleFreq: "daily",
//      },
//    }
//  );
//
//  const lastPrice: number | null = response.data?.[0]?.close ?? null;
//
//  await cli.set(
//    redisStockKey(symbol),
//    JSON.stringify(lastPrice),
//    { EX: 3 * 60 * 60, }
//  );
//
//  return lastPrice;
//}


//// Stocks REST endpoint
//app.get("/api/stocks", async (req: Request, res: Response): Promise<void> => {
//    try {
//      const SYMBOLS = ["AAPL", "TSLA", "MSFT", "GOOGL", "NVDA"];
//
//      const results = await Promise.all(
//        SYMBOLS.map(async (symbol) => {
//          const cached = await cli.get(
//            redisStockKey(symbol)
//          );
//
//          if (cached) {
//            return {symbol, price: JSON.parse(cached),};
//          }
//
//          const price = await fetchAndStoreStock(symbol);
//          return { symbol, price };
//        })
//      );
//
//      const prices: Record<string, number | null> = {};
//
//      results.forEach((item) => {
//        prices[item.symbol] = item.price;
//      });
//
//      res.json(prices);
//    } catch {
//      res.status(500).json({
//        error: "ERROR: Failed to fetch stocks",
//      });
//    }
//  }
//);



//// Fetch and cache current Weather
//async function fetchAndStoreWeather(city: string) {
//  const openWeatherKey = process.env.WEATHER_API;
//  const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${openWeatherKey}`;
//  const response = await fetch(url);
//  if (!response.ok) throw new Error(`Failed to fetch weather for ${city}`);
//  const data = await response.json();
//
//  // Cache in Redis for 1 hour
//  await cli.set(redisWeatherKey(city), JSON.stringify(data), { EX: 60 * 60 });
//  console.log(`Stored weather in Redis for: ${city}`);
//  return data;
//}


//// REST endpoint: /api/weather/:city
//app.get("/api/weather/:city", async (req, res) => {
//  const { city } = req.params;
//  const key = redisWeatherKey(city);
//
//  try {
//    // Check Redis cache first
//    const cached = await cli.get(key);
//    if (cached) {
//      console.log(`Served from Redis for: ${city}`);
//      return res.json(JSON.parse(cached));
//    }
//
//    // Fetch from OpenWeather API
//    const data = await fetchAndStoreWeather(city);
//    res.json(data);
//  } catch (err: unknown) {
//    console.error(err);
//    const message = err instanceof Error ? err.message : String(err);
//    res.status(500).json({ error: message });
//  }
//});



//// Fetch and cache 5-day forecast
//async function fetchAndStoreForecast(city: string) {
//  const openWeatherKey = process.env.WEATHER_API;
//  const url = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${openWeatherKey}`;
//  const response = await fetch(url);
//  if (!response.ok) throw new Error(`Failed to fetch forecast for ${city}`);
//  const data = await response.json();
//
//  // Store in Redis for 6 hours
//  await cli.set(redisForecastKey(city), JSON.stringify(data), { EX: 6 * 60 * 60 });
//  console.log(`Stored forecast in Redis for: ${city}`);
//  return data;
//}



//// REST endpoint: /api/forecast/:city
//app.get("/api/forecast/:city", async (req, res) => {
//  const { city } = req.params;
//  const key = redisForecastKey(city);
//
//  try {
//    // Check cache first
//    const cached = await cli.get(key);
//    if (cached) {
//      console.log(`Served forecast from Redis for: ${city}`);
//      return res.json(JSON.parse(cached));
//    }
//
//    // Fetch from OpenWeather and cache
//    const data = await fetchAndStoreForecast(city);
//    res.json(data);
//  } catch (err: unknown) {
//    console.error(err);
//    const message = err instanceof Error ? err.message : String(err);
//    res.status(500).json({ error: message });
//  }
//});



//// Fetch and store news for a given country/category
//async function fetchAndStoreNews(country: string, category: string) {
//  const url = `https://gnews.io/api/v4/top-headlines?category=${category}&lang=en&country=${country}&max=100&apikey=${newapikey}`;
//  const response = await fetch(url);
//  if (!response.ok) throw new Error(`Failed for ${country}-${category}`);
//  const data = await response.json();
//  await cli.set(redisNewsKey(country, category), JSON.stringify(data), { EX: 60 * 60 * 6 }); // expire after 6 hours
//  console.log(`Stored: ${country}-${category}`);
//  return data;
//}



//// REST endpoint for specific country + category
//app.get("/api/news/:country/:category", async (req, res) => {
//  const { country, category } = req.params;
//  const key = redisNewsKey(country, category);
//
//  try {
//    const cached = await cli.get(key);
//    if (cached) {
//      console.log(`Served from Redis: ${country}-${category}`);
//      return res.json(JSON.parse(cached));
//    }
//
//    // Otherwise fetch fresh and store
//    const data = await fetchAndStoreNews(country, category);
//    res.json(data);
//  } catch (err: unknown) {
//    console.error(err);
//    const message = err instanceof Error ? err.message : String(err);
//    res.status(500).json({ error: message });
//  }
//});


//// ===================== NEXAVIEW - CURATED NEWS =====================
//app.get("/api/curnews", async (req, res) => {
//  try {
//    const term = (req.query.term as string) ?? "Singapore";
//    const apikey = req.query.apikey as string | undefined;
//
//    if (!apikey) {
//      return res.status(400).json({ error: "Missing API key" });
//    }
//
//    const url = `https://newsapi.org/v2/everything?q=${term}&apiKey=${apikey}&lang=en`;
//    const response = await fetch(url);
//    const data = await response.json();
//    res.json(data);
//  } catch (err) {
//    console.error("Error fetching news:", err);
//    res.status(500).json({ error: "Failed to fetch news" });
//  }
//});


// ===================== MailsBox - GMAIL =====================


function getEmailBody(payload: any): string {
  const plainTextParts: string[] = [];
  const htmlParts: string[] = [];

  function extractParts(part: any) {
    // Ignore attachments
    if (part.filename) return;

    if (part.mimeType === "text/plain" && part.body?.data) {
      const decoded = Buffer.from(
        part.body.data.replace(/-/g, "+").replace(/_/g, "/"),
        "base64"
      ).toString("utf-8");

      plainTextParts.push(decoded);
    }

    if (part.mimeType === "text/html" && part.body?.data) {
      const decoded = Buffer.from(
        part.body.data.replace(/-/g, "+").replace(/_/g, "/"),
        "base64"
      ).toString("utf-8");

      htmlParts.push(decoded);
    }

    if (part.parts) {
      for (const child of part.parts) {
        extractParts(child);
      }
    }
  }

  extractParts(payload);

  // Prefer plain text when available
  if (plainTextParts.length > 0) {
    return plainTextParts.join("\n").trim();
  }

  // Convert HTML emails into readable text
  if (htmlParts.length > 0) {
    return htmlParts
      .map(html => convert(html, {
        wordwrap: false
      }))
      .join("\n")
      .trim();
  }

  return "";
}


// Fetch emails for the authenticated Firebase user
app.get("/api/gmail", verifyFirebaseUser, async (req: any, res) => {
  try {
    const gmail = await getGmailService(req.uid);

    // 1. Fetch latest 30 emails
    const result = await gmail.users.messages.list({
      userId: "me",
      maxResults: 30,
    });

    const messages = result.data.messages ?? [];

    // 2. Extract email information
    const emails = await Promise.all(
      messages.map(async (m) => {
        const msg = await gmail.users.messages.get({
          userId: "me",
          id: m.id!,
          format: "full",
        });

        const headers = msg.data.payload?.headers ?? [];
        const subject = headers.find((h) => h.name?.toLowerCase() === "subject")?.value ?? "";
        const from = headers.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
        const body = getEmailBody(msg.data.payload);

        return {
          id: m.id,
          from,
          subject,
          body,
          snippet: msg.data.snippet ?? "",
        };
      })
    );

    // 3. Send emails to AWS Lambda through API Gateway
    const classifierUrl = process.env.AWS_CLASSIFIER_URL;

    if (!classifierUrl) {
      throw new Error("Missing AWS_CLASSIFIER_URL");
    }

    // Forward the authenticated Firebase ID token to API Gateway.
    const authHeader = req.headers.authorization;

    const awsResponse = await fetch(classifierUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": authHeader!
      },
      body: JSON.stringify({
        emails: emails.map(email => ({
          id: email.id,
          subject: email.subject,
          body: email.body
        }))
      })
    });

    if (!awsResponse.ok) {
      throw new Error(
        `AWS Classifier returned status ${awsResponse.status}: ${await awsResponse.text()}`
      );
    }

    // 4. Receive predictions from AWS Lambda
    const classificationData = await awsResponse.json() as {
      results: Array<{
        id: string;
        priority: string;
        confidence: number;
      }>;
    };

    const predictions = new Map(
      classificationData.results.map((result) => [
        result.id,
        result
      ])
    );

    // 5. Combine original emails with predictions
    const analysedEmails = emails.map(email => {
      const prediction = typeof email.id === "string"
        ? predictions.get(email.id)
        : undefined;

      return {
        ...email,
        priority: prediction?.priority ?? "Unknown",
        confidence: prediction?.confidence ?? null,
      };
    });

    // 6. Return analysed emails to React
    res.json(analysedEmails);

  } catch (err) {
    
    res.status(500).json({
      error: "Failed to fetch emails.",
    });
  }
});


// Start Gmail OAuth for the authenticated Firebase user
app.post("/api/gmail/login", verifyFirebaseUser, async (req: any, res) => {
  try {
    const url = await getAuthUrl(req.uid);

    res.json({ url });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Unable to start Gmail authentication.",
    });
  }
});


// Google OAuth callback
app.get("/api/gmail/callback", async (req, res) => {
  try {
    const code = req.query.code as string;
    const state = req.query.state as string;

    if (!code || !state) {
      return res.status(400).send("Missing authorization code or state.");
    }

    // Identify the Firebase user associated with this OAuth request.
    const uid = await consumeOAuthState(state);

    // Save Gmail tokens under that user's UID.
    await handleOAuthCallback(code, uid);

    await db.collection("users").doc(uid).set(
      {
        gmailConnected: true,
      },
      { merge: true }
    );

    const frontendUrl =
      process.env.FRONTEND_URL ?? "http://localhost:5173";

    res.redirect(`${frontendUrl}/?gmail=connected`);
  } catch (err) {
    console.error(err);

    res.status(400).send(
      "Gmail authentication failed. Please try again."
    );
  }
});


// ================= SERVER STARTUP =================
const PORT = Number(process.env.PORT) || 8080;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${PORT}`);
});