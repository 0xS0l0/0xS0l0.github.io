
/* =====================================
   PRIVATE GALAXY CHAT
   COMPLETE JAVASCRIPT
===================================== */


/* =====================================
   1. SUPABASE CONFIGURATION
===================================== */

const SUPABASE_URL = "https://yowyebajissowgofwrtw.supabase.co";

const SUPABASE_KEY = "sb_publishable_1x1XNVf_TMSyYKBUTbRd3w_Vd8vPObE";

const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =====================================
   2. PARTICIPANTS
===================================== */

const participants = {
    "0xsolo1811@gmail.com": "Moon",
    "vathsalag452@gmail.com": "Venus"
};

let currentUser = null;
let chatChannel = null;

const renderedMessageIds = new Set();


/* =====================================
   3. DOM ELEMENTS
===================================== */

const loginPage = document.getElementById("loginPage");
const chatPage = document.getElementById("chatPage");

const loginForm = document.getElementById("loginForm");
const messageForm = document.getElementById("messageForm");

const messagesBox = document.getElementById("messages");

const loginButton = document.getElementById("loginButton");
const loginError = document.getElementById("loginError");

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const themeButton = document.getElementById("themeButton");

const emojiButton = document.getElementById("emojiButton");
const emojiPicker = document.getElementById("emojiPicker");


/* =====================================
   4. PAGE MANAGEMENT
===================================== */

function showLogin() {

    loginPage.classList.remove("hidden");

    chatPage.classList.add("hidden");

}

function showChat() {

    loginPage.classList.add("hidden");

    chatPage.classList.remove("hidden");

}


/* =====================================
   5. GALAXY THEME
===================================== */

function applyTheme(theme) {

    const light = theme === "light";

    document.body.classList.toggle("light-mode", light);

    themeButton.textContent = light ? "🌙" : "☀️";

    themeButton.setAttribute(
        "aria-label",
        light ? "Switch to dark mode" : "Switch to light mode"
    );

    localStorage.setItem("chat-theme", theme);

}

const savedTheme = localStorage.getItem("chat-theme") || "dark";

applyTheme(savedTheme);

themeButton.addEventListener("click", () => {

    const newTheme =
        document.body.classList.contains("light-mode")
            ? "dark"
            : "light";

    applyTheme(newTheme);

});


/* =====================================
   6. EMOJI PICKER
===================================== */

emojiButton.addEventListener("click", () => {

    emojiPicker.classList.toggle("hidden");

});

emojiPicker.querySelectorAll("button").forEach(button => {

    button.addEventListener("click", () => {

        const emoji = button.textContent;

        const start = messageInput.selectionStart;

        const end = messageInput.selectionEnd;

        messageInput.setRangeText(
            emoji,
            start,
            end,
            "end"
        );

        messageInput.focus();

        emojiPicker.classList.add("hidden");

    });

});

// Close emoji picker when clicking outside.

document.addEventListener("click", event => {

    if (
        !emojiPicker.contains(event.target) &&
        !emojiButton.contains(event.target)
    ) {

        emojiPicker.classList.add("hidden");

    }

});


/* =====================================
   7. MESSAGE TIME FORMAT
===================================== */

function formatTime(date) {

    return new Date(date).toLocaleString([], {

        dateStyle: "medium",

        timeStyle: "short"

    });

}


/* =====================================
   8. DISPLAY MESSAGES
===================================== */

function addMessage(message) {

    // Prevent duplicate messages.

    if (renderedMessageIds.has(message.id)) {
        return;
    }

    renderedMessageIds.add(message.id);

    const welcome = messagesBox.querySelector(
        ".welcome-message"
    );

    if (welcome) {
        welcome.remove();
    }

    const isMine =
        message.sender === currentUser.name;

    const messageElement = document.createElement("div");

    messageElement.className =
        `message ${isMine ? "mine" : "theirs"}`;

    const sender = document.createElement("div");

    sender.className = "sender";

    sender.textContent = message.sender;

    const content = document.createElement("div");

    content.className = "message-text";

    // textContent prevents HTML injection.

    content.textContent = message.content;

    const timestamp = document.createElement("div");

    timestamp.className = "timestamp";

    timestamp.textContent = formatTime(message.created_at);

    messageElement.append(
        sender,
        content,
        timestamp
    );

    messagesBox.appendChild(messageElement);

    messagesBox.scrollTop = messagesBox.scrollHeight;

}


/* =====================================
   9. LOAD MESSAGE HISTORY
===================================== */

async function loadMessages() {

    messagesBox.innerHTML = "";

    renderedMessageIds.clear();

    const { data, error } = await client

        .from("messages")

        .select("*")

        .order("created_at", {
            ascending: true
        })

        .limit(500);

    if (error) {

        console.error("Message loading error:", error);

        messagesBox.textContent =
            "Unable to load messages. Please refresh.";

        return false;

    }

    if (!data || data.length === 0) {

        messagesBox.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">✨</div>
                <h3>Welcome to our universe</h3>
                <p>Every conversation starts somewhere.</p>
            </div>
        `;

        return true;

    }

    data.forEach(addMessage);

    return true;

}


/* =====================================
   10. REAL-TIME MESSAGING
===================================== */

function subscribeToMessages() {

    if (chatChannel) {

        client.removeChannel(chatChannel);

        chatChannel = null;

    }

    chatChannel = client

        .channel("private-galaxy-chat")

        .on(
            "postgres_changes",

            {
                event: "INSERT",
                schema: "public",
                table: "messages"
            },

            (payload) => {

                if (currentUser) {

                    addMessage(payload.new);

                }

            }
        )

        .subscribe((status) => {

            console.log("Realtime status:", status);

            if (status === "CHANNEL_ERROR") {

                console.error(
                    "Realtime connection failed."
                );

            }

        });

}


/* =====================================
   11. START CHAT
===================================== */

async function startChat(user) {

    const email = user.email?.toLowerCase();

    if (!email || !participants[email]) {

        await client.auth.signOut();

        currentUser = null;

        showLogin();

        return;

    }

    currentUser = {

        email: email,

        name: participants[email]

    };

    showChat();

    await loadMessages();

    if (!currentUser) return;

    subscribeToMessages();

}


/* =====================================
   12. LOGIN
===================================== */

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("identity").value;

    const password = document.getElementById("password").value;

    loginButton.disabled = true;

    loginButton.textContent = "Entering Galaxy...";

    loginError.textContent = "";

    try {

        const { data, error } = await client.auth.signInWithPassword({

            email,

            password

        });

        if (error) {

            loginError.textContent =
                "Incorrect email or password.";

            return;

        }

        document.getElementById("password").value = "";

        await startChat(data.user);

    } catch (error) {

        console.error(error);

        loginError.textContent =
            "Something went wrong. Please try again.";

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "Enter the Galaxy ✨";

    }

});


/* =====================================
   13. SEND MESSAGE
===================================== */

messageForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!currentUser) return;

    const content = messageInput.value.trim();

    if (!content || content.length > 5000) return;

    sendButton.disabled = true;

    try {

        const { error } = await client

            .from("messages")

            .insert({

                sender: currentUser.name,

                content: content

            });

        if (error) {

            console.error("Sending error:", error);

            alert(
                "Message could not be sent. Please try again."
            );

            return;

        }

        messageInput.value = "";

        messageInput.focus();

    } catch (error) {

        console.error(error);

        alert("Something went wrong while sending.");

    } finally {

        sendButton.disabled = false;

    }

});


/* =====================================
   14. LOGOUT
===================================== */

document.getElementById("logoutButton")

    .addEventListener("click", async () => {

        const oldChannel = chatChannel;

        chatChannel = null;

        currentUser = null;

        renderedMessageIds.clear();

        if (oldChannel) {

            await client.removeChannel(oldChannel);

        }

        const { error } = await client.auth.signOut();

        if (error) {

            console.error("Logout error:", error);

        }

        messagesBox.innerHTML = "";

        showLogin();

    });


/* =====================================
   15. RESTORE LOGIN SESSION
===================================== */

async function initialize() {

    showLogin();

    const { data, error } = await client.auth.getSession();

    if (error) {

        console.error("Session error:", error);

        return;

    }

    if (data.session) {

        await startChat(data.session.user);

    }

}

initialize();

