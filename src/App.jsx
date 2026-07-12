import { useEffect, useState } from "react";
import "./App.css";

const publicKey = import.meta.env.VITE_REACT_PAYMONGO_PUBLICKEY_LIVE || "";

function App() {
  const [image, setImage] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Ready to create a payment");
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  const [clientKey, setClientKey] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!paymentIntentId || !clientKey) return undefined;

    const intervalId = window.setInterval(async () => {
      try {
        const response = await fetch(
          `https://api.paymongo.com/v1/payment_intents/${paymentIntentId}?client_key=${clientKey}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              // Public key auth is only valid here because client_key is
              // passed above — PayMongo uses it to scope the read to this
              // specific intent instead of requiring the secret key.
              Authorization: "Basic " + btoa(`${publicKey}:`),
            },
          },
        );

        const payload = await response.json();

        if (!response.ok) {
          console.error(payload?.errors?.[0]?.detail || payload);
          return;
        }

        const nextStatus = payload?.data?.attributes?.status;

        if (nextStatus) {
          setStatus(
            nextStatus === "succeeded"
              ? "Payment completed successfully"
              : nextStatus.replace(/_/g, " "),
          );
        }

        if (nextStatus === "succeeded") {
          window.clearInterval(intervalId);
          setShowSuccess(true);
        }
      } catch (pollError) {
        console.error(pollError);
      }
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [paymentIntentId, clientKey]);

  const createPayment = async () => {
    if (!publicKey) {
      setError("The PayMongo public key is missing.");
      return;
    }

    setIsLoading(true);
    setError("");
    setShowSuccess(false);
    setImage(null);
    setStatus("Creating your QR payment...");

    try {
      const paymentIntentResponse = await fetch(
        "https://api.paymongo.com/v1/payment_intents",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Basic " + btoa(`${publicKey}:`),
          },
          body: JSON.stringify({
            data: {
              attributes: {
                amount: 500,
                currency: "PHP",
                payment_method_allowed: ["qrph"],
                description: "Jaymar-paymongo-qrph",
              },
            },
          }),
        },
      );

      const intentPayload = await paymentIntentResponse.json();

      if (!paymentIntentResponse.ok) {
        throw new Error(
          intentPayload?.errors?.[0]?.detail ||
            "Unable to create payment intent.",
        );
      }

      const intentId = intentPayload?.data?.id;
      const intentClientKey = intentPayload?.data?.attributes?.client_key;

      if (!intentId || !intentClientKey) {
        throw new Error(
          "The payment intent did not return the needed details.",
        );
      }

      const paymentMethodResponse = await fetch(
        "https://api.paymongo.com/v1/payment_methods",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Basic " + btoa(`${publicKey}:`),
          },
          body: JSON.stringify({
            data: {
              attributes: {
                type: "qrph",
              },
            },
          }),
        },
      );

      const paymentMethodPayload = await paymentMethodResponse.json();

      if (!paymentMethodResponse.ok) {
        throw new Error(
          paymentMethodPayload?.errors?.[0]?.detail ||
            "Unable to create payment method.",
        );
      }

      const paymentMethodId = paymentMethodPayload?.data?.id;

      if (!paymentMethodId) {
        throw new Error("The payment method id was not returned.");
      }

      const attachResponse = await fetch(
        `https://api.paymongo.com/v1/payment_intents/${intentId}/attach`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Basic " + btoa(`${publicKey}:`),
          },
          body: JSON.stringify({
            data: {
              attributes: {
                payment_method: paymentMethodId,
                client_key: intentClientKey,
              },
            },
          }),
        },
      );

      const attachPayload = await attachResponse.json();

      if (!attachResponse.ok) {
        throw new Error(
          attachPayload?.errors?.[0]?.detail ||
            "Unable to attach the QR payment.",
        );
      }

      const imageUrl =
        attachPayload?.data?.attributes?.next_action?.code?.image_url;

      if (!imageUrl) {
        throw new Error("No QR code was returned from PayMongo.");
      }

      setImage(imageUrl);
      setPaymentIntentId(intentId);
      setClientKey(intentClientKey);
      setStatus("Waiting for payment confirmation");
    } catch (creationError) {
      setError(
        creationError.message ||
          "Something went wrong while creating the payment.",
      );
      setStatus("Payment setup failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">PayMongo QR Checkout</p>
          <p>
            Created by:{" "}
            <a
              className="text-blue-500"
              href="https://jayharronabejar.vercel.app/"
              target="_blank"
            >
              Jaymar921
            </a>{" "}
            | Source code:{" "}
            <a
              className="text-blue-400"
              href="https://github.com/jaymar921/paymongo-qrph"
              target="_blank"
            >
              paymongo-qrph
            </a>
          </p>
          <h1>Fast, friendly payments with a QR code.</h1>
          <p className="subtext">
            Start a test payment, scan the QR, and watch your order complete
            automatically.
          </p>
          <button
            className="primary-button"
            onClick={createPayment}
            disabled={isLoading}
          >
            {isLoading ? "Generating QR..." : "Create QR payment"}
          </button>
        </div>

        <div className="summary-card">
          <div className="summary-row">
            <span>Amount</span>
            <strong>PHP 5.00</strong>
          </div>
          <div className="summary-row">
            <span>Method</span>
            <strong>QR PH</strong>
          </div>
          <div className="summary-row">
            <span>Status</span>
            <strong className="status-pill">{status}</strong>
          </div>
        </div>
      </div>

      {error && <div className="message message-error">{error}</div>}

      {image ? (
        <div className="qr-card">
          <div className="qr-panel">
            <img className="qr-image" src={image} alt="PayMongo QR code" />
          </div>
          <div className="qr-copy">
            <h2>Scan and pay</h2>
            <p>
              Open your banking app and scan the QR code above to complete the
              test payment.
            </p>
            <p className="small-note">
              The app checks every 5 seconds for your successful payment.
            </p>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <h2>No payment started yet</h2>
          <p>
            Use the button above to generate a payment intent and show a QR code
            instantly.
          </p>
        </div>
      )}

      {showSuccess && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Payment successful</h3>
            <p>Your QR payment was completed and the order is now confirmed.</p>
            <button
              className="secondary-button"
              onClick={() => setShowSuccess(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
