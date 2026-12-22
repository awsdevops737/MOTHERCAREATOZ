import { useEffect, useRef, useState } from "react";
import "./ChatWidget.css";

// Mother Care AI assistant (prototype attached to the website).
// Rule-based today, AI-ready: to go live with a real model, replace replyFor()
// with a POST to your own /api/chat endpoint that calls the AI provider with
// these same rules (English/Hindi/Hinglish, product help, never quote prices,
// always offer mothercareatoz.in / WhatsApp). Keep API keys on the server only.

const WHATSAPP = "https://wa.me/917207560510";
const SHOP = "Shop No.1, Hasmathpet Road, beside Vennela Hospital, Old Bowenpally, Secunderabad. Open daily 9 am–11:30 pm.";

const GREETING =
  "Namaste! Main Mother Care assistant hoon. Diaper size, newborn gift, feeding, toys ya shop timing — kuch bhi poochiye. (Ask me in English, Hindi or Hinglish.)";

const QUICK = [
  "Diaper size for my baby",
  "Newborn gift ideas",
  "Adult diaper pants size",
  "Shop timing & address",
];

function detectLang(text) {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (/\b(kya|hai|chahiye|kaise|kitna|kahan|kab|mera|meri|baby ke|liye|batao|dikhao)\b/i.test(text)) return "hinglish";
  return "en";
}

function diaperSize(kg) {
  if (kg < 5) return "NB / S";
  if (kg < 8) return "S / M";
  if (kg < 12) return "M / L";
  if (kg < 17) return "L / XL";
  return "XL / XXL";
}

export function replyFor(raw) {
  const text = (raw || "").trim();
  const t = text.toLowerCase();
  const lang = detectLang(text);
  const kg = parseFloat((t.match(/(\d+(?:\.\d+)?)\s*(kg|kilo)/) || [])[1]);

  if (/(\bprice|\bcost\b|\brates?\b|\bkitna\b|\bdaam\b|₹|\brs\b)/.test(t)) {
    return {
      text:
        lang === "en"
          ? "For the latest price and offers, please see the product on mothercareatoz.in or message us on WhatsApp — we will confirm right away."
          : "Latest price aur offers ke liye product mothercareatoz.in par dekhiye, ya WhatsApp par message kijiye — hum turant confirm kar denge.",
      search: null,
    };
  }
  if (/(adult|bade|buzurg|senior)/.test(t) && /(diaper|pant)/.test(t)) {
    return {
      text:
        lang === "en"
          ? "We have adult diaper pants in M, L, XL and XXL (pack of 10). Choose by waist size: M up to about 40 inch, L/XL/XXL for larger waist. Tap below to see them, or WhatsApp us your waist size and we will suggest the right one."
          : "Adult diaper pants M, L, XL, XXL size mein hain (10 ka pack). Waist size se choose kijiye — M lagbhag 40 inch tak, usse bada waist ho to L/XL/XXL. Neeche dekhiye, ya WhatsApp par waist size bhejie, hum sahi size bata denge.",
      search: "adult diaper pants",
    };
  }
  if (/(diaper|nappy|pants)/.test(t)) {
    const size = kg ? diaperSize(kg) : null;
    return {
      text: size
        ? lang === "en"
          ? `For a ${kg} kg baby, try size ${size} diaper pants. We stock Mamy Poko, Little Angel, Teddyy, LuvLap and Alfaby. Tap below to see options, or WhatsApp us for help choosing.`
          : `${kg} kg baby ke liye size ${size} diaper pants try kijiye. Mamy Poko, Little Angel, Teddyy, LuvLap aur Alfaby milte hain. Neeche options dekhiye, ya WhatsApp par poochiye.`
        : lang === "en"
          ? "Tell me your baby's weight (for example '6 kg') and I will suggest the diaper size. We stock Mamy Poko, Little Angel, Teddyy, LuvLap and Alfaby."
          : "Baby ka weight bataiye (jaise '6 kg'), main diaper size suggest kar dunga. Mamy Poko, Little Angel, Teddyy, LuvLap aur Alfaby milte hain.",
      search: "diaper pants",
    };
  }
  if (/(gift|newborn|baby shower|janam)/.test(t)) {
    return {
      text:
        lang === "en"
          ? "For a newborn gift, parents love gift packs, soft blankets/wrappers, feeding essentials and rattles. Tap below to browse, or WhatsApp us your budget range and we will make a gift set."
          : "Newborn gift ke liye gift pack, soft blanket/wrapper, feeding essentials aur rattles best rahte hain. Neeche dekhiye, ya WhatsApp par apna budget bataiye, hum gift set bana denge.",
      search: "gift",
    };
  }
  if (/(feeding|bottle|breast pump|nibbler|sipper|doodh)/.test(t)) {
    return {
      text:
        lang === "en"
          ? "We have feeding bottles, manual breast pumps, nibblers and sippers. Tap below to see feeding essentials, or WhatsApp us your baby's age for a suggestion."
          : "Feeding bottles, manual breast pump, nibbler aur sipper milte hain. Neeche feeding essentials dekhiye, ya WhatsApp par baby ki age bataiye.",
      search: "feeding",
    };
  }
  if (/\b(toys?|cars?|khel|khilona|rc)\b/.test(t)) {
    return {
      text:
        lang === "en"
          ? "We have RC cars, dancing toys, building blocks and more for toddlers. Tap below to see toys, or tell me the child's age on WhatsApp."
          : "RC cars, dancing toys, building blocks aur bahut kuch hai. Neeche toys dekhiye, ya WhatsApp par bacche ki age bataiye.",
      search: "toy",
    };
  }
  if (/\b(shop|address|timing|open|kahan|kab|location|bowenpally)\b/.test(t)) {
    return { text: `${SHOP} You can also order on mothercareatoz.in or WhatsApp +91 72075 60510.`, search: null };
  }
  if (/(delivery|deliver|shipping|courier|ghar)/.test(t)) {
    return {
      text:
        lang === "en"
          ? "Order on mothercareatoz.in for home delivery, or WhatsApp us your area/pincode and we will confirm delivery. Shop pickup is also available in Old Bowenpally."
          : "Home delivery ke liye mothercareatoz.in par order kijiye, ya WhatsApp par apna area/pincode bhejie. Old Bowenpally shop se pickup bhi ho jayega.",
      search: null,
    };
  }
  if (/(return|exchange|refund|wapas)/.test(t)) {
    return {
      text:
        lang === "en"
          ? "For returns or exchange help, please WhatsApp us with your order details and we will guide you."
          : "Return ya exchange ke liye order details ke saath WhatsApp kijiye, hum guide kar denge.",
      search: null,
    };
  }
  if (/\b(hi|hello|namaste|salam|hey)\b/.test(t)) return { text: GREETING, search: null };
  return {
    text:
      lang === "en"
        ? "I can help with diaper size, newborn gifts, feeding, toys, adult diaper pants and shop timing. For anything else, WhatsApp us and the shop team will reply."
        : "Main diaper size, newborn gift, feeding, toys, adult diaper pants aur shop timing mein help kar sakta hoon. Baaki ke liye WhatsApp kijiye, shop team reply karegi.",
    search: null,
  };
}

export default function ChatWidget({ onSearch }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([{ from: "bot", text: GREETING }]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open && endRef.current) endRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = (raw) => {
    const text = (raw || input).trim();
    if (!text) return;
    const reply = replyFor(text);
    setMessages((m) => [...m, { from: "user", text }, { from: "bot", ...reply }]);
    setInput("");
  };

  return (
    <div className="mc-chat">
      {open && (
        <section className="mc-chat-panel" aria-label="Mother Care assistant chat">
          <header className="mc-chat-head">
            <div>
              <strong>Mother Care Assistant</strong>
              <small>English · Hindi · Hinglish</small>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
          </header>
          <div className="mc-chat-body">
            {messages.map((m, i) => (
              <div key={i} className={`mc-msg ${m.from}`}>
                <p>{m.text}</p>
                {m.search && (
                  <button type="button" className="mc-msg-btn" onClick={() => { onSearch && onSearch(m.search); setOpen(false); }}>
                    See on website
                  </button>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="mc-chat-quick">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => send(q)}>{q}</button>
            ))}
          </div>
          <form
            className="mc-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask… e.g. 6 kg baby diaper size"
              aria-label="Type your question"
            />
            <button type="submit">Send</button>
          </form>
          <a className="mc-chat-wa" href={WHATSAPP} target="_blank" rel="noreferrer">
            Chat on WhatsApp · +91 72075 60510
          </a>
        </section>
      )}
      <button
        type="button"
        className="mc-chat-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Mother Care assistant" : "Open Mother Care assistant"}
      >
        {open ? "×" : "💬"}
        {!open && <span>Help</span>}
      </button>
    </div>
  );
}
