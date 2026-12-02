<!-- ===================== ANIMATED HEADER ===================== -->
<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:4630EB,100:000020&height=220&section=header&text=Expo%20App%20📱&fontSize=60&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Build%20once%20•%20Run%20everywhere&descAlignY=58&descSize=20" width="100%"/>

<!-- Typing animation -->
<a href="https://expo.dev">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=24&pause=1000&color=4630EB&center=true&vCenter=true&width=600&lines=Welcome+to+your+Expo+App+👋;Run+on+Android+🤖+iOS+🍎+%26+Web+🌐;Powered+by+React+Native+⚛️;Start+editing+the+app%2F+folder+✨" alt="Typing SVG" />
</a>

<br/>

[![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)

![Android](https://img.shields.io/badge/Android-3DDC84?style=flat-square&logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-000000?style=flat-square&logo=apple&logoColor=white)
![Web](https://img.shields.io/badge/Web-FF7139?style=flat-square&logo=googlechrome&logoColor=white)
![Made with Love](https://img.shields.io/badge/Made%20with-❤️-red?style=flat-square)

Created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app)

</div>

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 📑 Table of Contents

- [🚀 Get Started](#-get-started)
- [📲 Run the App](#-run-the-app)
- [🗂️ Project Structure](#️-project-structure)
- [🔄 Get a Fresh Project](#-get-a-fresh-project)
- [📚 Learn More](#-learn-more)
- [🤝 Join the Community](#-join-the-community)

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 🚀 Get Started

> **Just 2 steps and you're live!** ⚡

<details open>
<summary><b>1️⃣ Install dependencies</b></summary>
<br/>

```bash
npm install
```

</details>

<details open>
<summary><b>2️⃣ Start the app</b></summary>
<br/>

```bash
npx expo start
```

> [!TIP]
> Scan the QR code in the terminal with the **Expo Go** app on your phone to see your app instantly 📸

</details>

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 📲 Run the App

After starting, the terminal gives you options to open the app. **Click a platform to expand** 👇

<details>
<summary>🛠️ <b>Development Build</b></summary>
<br/>

A full-featured custom build of your app with native modules.
➡️ [Read the guide](https://docs.expo.dev/develop/development-builds/introduction/)

</details>

<details>
<summary>🤖 <b>Android Emulator</b> &nbsp;—&nbsp; press <kbd>a</kbd></summary>
<br/>

Run on a virtual Android device using Android Studio.
➡️ [Setup the emulator](https://docs.expo.dev/workflow/android-studio-emulator/)

</details>

<details>
<summary>🍎 <b>iOS Simulator</b> &nbsp;—&nbsp; press <kbd>i</kbd></summary>
<br/>

Run on a virtual iPhone (requires macOS + Xcode).
➡️ [Setup the simulator](https://docs.expo.dev/workflow/ios-simulator/)

</details>

<details>
<summary>📦 <b>Expo Go</b> &nbsp;—&nbsp; scan the QR code</summary>
<br/>

A limited sandbox for quickly trying out app development with Expo.
➡️ [Download Expo Go](https://expo.dev/go)

</details>

<details>
<summary>🌐 <b>Web Browser</b> &nbsp;—&nbsp; press <kbd>w</kbd></summary>
<br/>

Open your app directly in the browser — no device needed!

</details>

### ⌨️ Keyboard Shortcuts

| Key | Action |
|:---:|:-------|
| <kbd>a</kbd> | Open Android |
| <kbd>i</kbd> | Open iOS |
| <kbd>w</kbd> | Open Web |
| <kbd>r</kbd> | Reload app |
| <kbd>m</kbd> | Toggle menu |

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 🗂️ Project Structure

Start developing by editing the files inside the **`app`** directory.
This project uses ✨ [file-based routing](https://docs.expo.dev/router/introduction) — every file in `app/` becomes a screen.

<details>
<summary><b>📁 Click to view folder tree</b></summary>
<br/>

```
📦 my-expo-app
 ┣ 📂 app/            → Screens & routes (start here!)
 ┣ 📂 assets/         → Images, fonts & icons
 ┣ 📂 components/     → Reusable UI components
 ┣ 📂 constants/      → Colors & app-wide constants
 ┣ 📂 hooks/          → Custom React hooks
 ┣ 📜 app.json        → Expo configuration
 ┗ 📜 package.json    → Dependencies & scripts
```

</details>

```mermaid
flowchart LR
    A[📂 app/] --> B[index.tsx<br/>🏠 Home]
    A --> C[explore.tsx<br/>🔍 Explore]
    A --> D[_layout.tsx<br/>🧭 Navigation]
    style A fill:#4630EB,color:#fff
    style B fill:#000020,color:#fff
    style C fill:#000020,color:#fff
    style D fill:#000020,color:#fff
```

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 🔄 Get a Fresh Project

When you're ready to start from scratch, run:

```bash
npm run reset-project
```

> [!WARNING]
> This moves the starter code to **`app-example/`** and creates a blank **`app/`** directory for you to start developing.

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 📚 Learn More

<table>
<tr>
<td align="center" width="50%">
<a href="https://docs.expo.dev/">
<img src="https://img.shields.io/badge/📖_Expo_Docs-4630EB?style=for-the-badge" /><br/>
</a>
<sub>Fundamentals & advanced <a href="https://docs.expo.dev/guides">guides</a></sub>
</td>
<td align="center" width="50%">
<a href="https://docs.expo.dev/tutorial/introduction/">
<img src="https://img.shields.io/badge/🎓_Expo_Tutorial-000020?style=for-the-badge" /><br/>
</a>
<sub>Step-by-step app for Android, iOS & Web</sub>
</td>
</tr>
</table>

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%"/>

## 🤝 Join the Community

<div align="center">

Join developers from around the world creating universal apps 🌍

[![GitHub](https://img.shields.io/badge/Expo_on_GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/expo/expo)
[![Discord](https://img.shields.io/badge/Discord_Community-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://chat.expo.dev)

### ⭐ If you like this project, give it a star!

</div>

<!-- ===================== ANIMATED FOOTER ===================== -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:000020,100:4630EB&height=120&section=footer&text=Happy%20Coding!%20🚀&fontSize=28&fontColor=ffffff&animation=twinkling&fontAlignY=70" width="100%"/>
