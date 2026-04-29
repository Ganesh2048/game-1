# Project Foundation - Tactical WebGL FPS

A high-performance, multiplayer First Person Shooter built with Next.js, React Three Fiber, Rapier Physics, and Socket.io.

https://github.com/user-attachments/assets/ad290076-2f3b-4720-9289-4da9562764f6

## 🚀 Getting Started

Follow these instructions to set up the project on your local machine for development and testing.

### Prerequisites

- [Node.js](https://nodejs.org/) (Version 18 or higher recommended)
- [npm](https://www.npmjs.com/) (Checked via `npm -v`)
- [Git](https://git-scm.com/)

### 📥 Installation

1. **Clone the repository**
   Open your terminal and run:
   ```bash
   git clone <repository-url>
   cd game-1
   ```

2. **Install dependencies**
   Install all necessary packages for both the frontend and backend:
   ```bash
   npm install
   ```

---

## 🎮 How to Run

You need to run both the **Socket.io Game Server** (Backend) and the **Next.js Client** (Frontend).

### Option 1: One-Click Start (Recommended)
We have configured a script to launch everything at once.
```bash
npm run dev:all
```
*This command starts the backend server on port 3001 and the frontend client on port 3000.*

### Option 2: Manual Start (Separate Terminals)
If you prefer to see logs separately, open **two terminal windows**:

**Terminal 1 (Backend Server):**
```bash
npm run server
```
*You should see: `Socket.io server running on http://localhost:3001`*

**Terminal 2 (Frontend Client):**
```bash
npm run dev
```
*Open [http://localhost:3000](http://localhost:3000) in your browser.*

---

## 🕹️ Controls

| Key | Action |
| :--- | :--- |
| **W, A, S, D** | Move Character |
| **SPACE** | Jump |
| **MOUSE** | Aim Look |
| **LMB (Click)** | Shoot Weapon |
| **R** | Reload |
| **1 / 2** | Switch Weapon (SMG / Sniper) |
| **ESC** | Unlock Cursor / Open Menu |

---

## 🌐 Multiplayer & Network

- **Localhost**: By default, the game connects to `http://localhost:3001`.
- **Rooms**: You can create a private room or join an existing one using a Room ID.
- **Port Forwarding**: To play with friends over the internet without deploying, you can use VSCode Ports or **ngrok** to forward port `3001` (Server) and `3000` (Client).
  - *Note: If tunneling, ensure you update the socket connection URL in `src/components/SocketManager.tsx`.*

## 🛠️ Built With

- **Framework**: [Next.js 14](https://nextjs.org/)
- **3D Engine**: [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) (Three.js)
- **Physics**: [Rapier.js](https://rapier.rs/)
- **Networking**: [Socket.io](https://socket.io/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
