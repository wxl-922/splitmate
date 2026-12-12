# Splitmate

[English](#english) · [简体中文](#简体中文)

---

## English

Splitmate is an offline split-bill app for iOS and Android. Create a group, add bills, and it works out who owes whom with as few transfers as possible.

- **Fully offline.** No account, no server, no sign-up. All data is stored in a SQLite database on your phone.
- **Exact to the cent.** Money is stored as integer cents, and every bill's shares always add up to its total.
- **Optional AI drafts.** Describe a bill in plain words and an AI service you choose turns it into a draft. This is the only feature that uses the network, and it talks straight from your phone to your provider.
- Light and dark themes, English and Simplified Chinese.

### Run it locally

You can run Splitmate on a real phone or on an emulator/simulator.

#### Install

You need Node.js `>= 20.19.4` (Node 22 works).

```bash
git clone https://github.com/wxl-922/splitmate.git
cd splitmate/apps/mobile
npm install
```

#### Option 1: Expo Go (quickest, no Android Studio or Xcode)

1. Install **Expo Go** on your phone. The project uses **Expo SDK 54**, so you need an Expo Go version that supports SDK 54.
2. Start the dev server:

   ```bash
   npx expo start
   ```

3. With the phone on the same Wi-Fi as your computer, scan the QR code in the terminal: with the Expo Go app on Android, or with the Camera app on iPhone.

The Expo Go in the app stores usually supports only the newest Expo SDK, so it may refuse to open this project. On Android you can install the Expo Go build for SDK 54 from [expo.dev/go](https://expo.dev/go). On a real iPhone, older Expo Go versions can't be installed; use option 2 instead.

#### Option 2: Development build (on a phone or an emulator)

This compiles the app itself and installs it, so it works whatever Expo Go version you have.

**Android** needs [Android Studio](https://developer.android.com/studio). Connect a phone with USB debugging on, or start an emulator, then run:

```bash
npx expo run:android
```

**iOS** needs a Mac with [Xcode](https://developer.apple.com/xcode/).

```bash
npx expo run:ios            # iOS Simulator
npx expo run:ios --device   # iPhone connected by cable
```

To install on your own iPhone, a free Apple ID is enough for signing (pick your team in Xcode when asked, and turn on Developer Mode on the phone). Apps signed with a free Apple ID stop opening after 7 days; run the command again to reinstall.

The first run generates the native `android/` or `ios/` folder and compiles the app, which takes a few minutes. Later runs are faster. Once the app is installed, you can start only the JavaScript dev server with `npx expo start` and reopen the app.

If you only want to use the app on an Android phone, you can also build an APK and install it directly; see [Build an installable app](#build-an-installable-app).

#### Tests

```bash
cd apps/mobile
npm test
```

The unit tests (Vitest) cover money math, split rebalancing, settlement, the local database layer, and AI draft parsing.

### Build an installable app

#### Option A: EAS Build (cloud, recommended)

The project includes an [`eas.json`](apps/mobile/eas.json) with three profiles: `development`, `preview` (an Android APK you can install directly) and `production`.

1. Install the CLI and log in to your own Expo account:

   ```bash
   npm install -g eas-cli
   eas login
   ```

2. If you forked this repo, link it to your own Expo project first. In [`apps/mobile/app.json`](apps/mobile/app.json):
   - delete `expo.extra.eas.projectId` (it belongs to the original author's Expo account)
   - change `expo.android.package` (and add `expo.ios.bundleIdentifier`) to an ID of your own, such as `com.yourname.splitmate`

   Then run:

   ```bash
   cd apps/mobile
   eas init
   ```

3. Build:

   ```bash
   eas build --platform android --profile preview      # APK to install on any Android phone
   eas build --platform android --profile production   # AAB for Google Play
   eas build --platform ios --profile production       # needs an Apple Developer account
   ```

   When the build finishes, EAS gives you a download link (and a QR code for the APK).

#### Option B: Local Android release build

No Expo account needed:

```bash
cd apps/mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. By default it is signed with a debug key, which is fine for installing on your own phones. To publish it on a store, set up your own signing key first; see [Expo's guide](https://docs.expo.dev/guides/local-app-production/).

### How to use

1. **Create a bill group.** On the **Bill groups** tab, tap **Create bill group**, give it a name, and add members (a name plus an emoji or a colored letter avatar). You can also copy the members of a saved group.
2. **Add bills.** In the group, tap **New bill**. Enter a name, date and total, then choose **Who paid** and **Who shares**. The amount is split evenly by default.
3. **Adjust the split.** Type a custom amount for anyone and the rest is rebalanced across the others. Tap **Reset even** to go back to an even split. Payer amounts work the same way.
4. **Settle up.** The group page shows **Settle up**: the fewest transfers that clear every balance. When someone actually pays, tap **Record transfer** and the balances update. Past payments appear in **Transfer history**.
5. **Look at each member.** Tap a member to see how much they paid, how much they spent, and every bill they are part of.
6. **Reuse groups.** On the **Groups** tab, save member lists you use often (housemates, a travel crew) and start new bill groups from them.
7. **Settings.** Switch between light and dark themes and between English and Chinese.

#### Optional: AI bill drafts

1. Get an API key from any provider with an **OpenAI-compatible** chat completions API.
2. In **Settings → AI service**, enter the **API key**, the **Base URL** (for example `https://api.example.com/v1`) and the **Model** name, then tap **Test connection** and **Save**.
3. In a group, tap **AI bill** and describe the expense, for example "Dinner 120, Alice paid, split between Alice, Bob and Carol". Tap **Create draft**, check it, then tap **Use draft** to open it in the normal bill editor before saving.

The key is kept in the device's secure storage (Keychain on iOS, Keystore on Android) and is sent only to the base URL you entered. Splitmate has no server of its own.

### Project layout

```
apps/mobile/            React Native (Expo) app
  src/lib/              money math, splitting, settlement, SQLite repository
  src/screens/          screens
  src/components/       shared UI components
  src/services/         AI draft client and secure settings storage
  src/__tests__/        unit tests
docs/offline-mvp.md     product rules, data model, settlement algorithm
```

For the split and settlement rules in detail, see [docs/offline-mvp.md](docs/offline-mvp.md).

---

## 简体中文

Splitmate 是一个离线 AA 记账 App，支持 iOS 和 Android。建一个账单组、记几笔账，它会算出谁该给谁多少钱，并且转账次数尽量少。

- **完全离线。** 不需要账号，没有服务器，不用注册。所有数据都存在手机本地的 SQLite 数据库里。
- **精确到分。** 金额以整数「分」存储，每笔账单的分摊加起来一定等于总额。
- **可选的 AI 草稿。** 用一句话描述账单，你自己选的 AI 服务会把它变成账单草稿。这是唯一需要联网的功能，请求直接从手机发到你的服务商。
- 支持浅色/深色主题，支持简体中文和英文。

### 本地运行

可以在真机上运行，也可以在模拟器上运行。

#### 安装依赖

需要 Node.js `>= 20.19.4`（Node 22 可用）。

```bash
git clone https://github.com/wxl-922/splitmate.git
cd splitmate/apps/mobile
npm install
```

#### 方式一：Expo Go（最快，不需要 Android Studio 或 Xcode）

1. 在手机上安装 **Expo Go**。项目使用的是 **Expo SDK 54**，所以需要支持 SDK 54 的 Expo Go 版本。
2. 启动开发服务器：

   ```bash
   npx expo start
   ```

3. 手机和电脑连同一个 Wi-Fi，扫描终端里的二维码：Android 用 Expo Go 扫，iPhone 用系统相机扫。

应用商店里的 Expo Go 一般只支持最新的 Expo SDK，可能打不开这个项目。Android 可以从 [expo.dev/go](https://expo.dev/go) 下载对应 SDK 54 的 Expo Go 安装包；iPhone 真机装不了旧版 Expo Go，请用方式二。

#### 方式二：开发构建（真机或模拟器）

这种方式会把 App 本身编译出来再安装，和 Expo Go 的版本无关。

**Android** 需要安装 [Android Studio](https://developer.android.com/studio)。连接一台打开了 USB 调试的手机，或者启动一个模拟器，然后运行：

```bash
npx expo run:android
```

**iOS** 需要一台装有 [Xcode](https://developer.apple.com/xcode/) 的 Mac。

```bash
npx expo run:ios            # iOS 模拟器
npx expo run:ios --device   # 用数据线连接的 iPhone
```

装到自己的 iPhone 上，用免费的 Apple ID 签名就够了（按提示在 Xcode 里选择你的 Team，并在手机上打开「开发者模式」）。用免费 Apple ID 签名的 App 7 天后会打不开，重新运行一次命令就能再装上。

第一次运行会生成原生的 `android/` 或 `ios/` 目录并编译 App，需要几分钟，之后会快很多。App 装好以后，也可以只用 `npx expo start` 启动 JavaScript 开发服务器，再打开 App。

如果只是想在 Android 手机上用，也可以直接打一个 APK 安装，见 [打包安装包](#打包安装包)。

#### 测试

```bash
cd apps/mobile
npm test
```

单元测试（Vitest）覆盖金额计算、分摊重新平衡、结算、本地数据库层和 AI 草稿解析。

### 打包安装包

#### 方式 A：EAS Build（云端打包，推荐）

项目里有一份 [`eas.json`](apps/mobile/eas.json)，包含三个配置：`development`、`preview`（可以直接安装的 Android APK）和 `production`。

1. 安装命令行工具并登录你自己的 Expo 账号：

   ```bash
   npm install -g eas-cli
   eas login
   ```

2. 如果你是 fork 的这个仓库，先把它关联到你自己的 Expo 项目。在 [`apps/mobile/app.json`](apps/mobile/app.json) 里：
   - 删除 `expo.extra.eas.projectId`（它属于原作者的 Expo 账号）
   - 把 `expo.android.package` 改成你自己的 ID（iOS 还需要加上 `expo.ios.bundleIdentifier`），例如 `com.yourname.splitmate`

   然后运行：

   ```bash
   cd apps/mobile
   eas init
   ```

3. 打包：

   ```bash
   eas build --platform android --profile preview      # 生成 APK，任何 Android 手机都能装
   eas build --platform android --profile production   # 生成 AAB，用于上架 Google Play
   eas build --platform ios --profile production       # 需要 Apple 开发者账号
   ```

   打包完成后 EAS 会给出下载链接（APK 还会附带二维码）。

#### 方式 B：本地打 Android 正式包

不需要 Expo 账号：

```bash
cd apps/mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

APK 会生成在 `android/app/build/outputs/apk/release/app-release.apk`。默认使用调试密钥签名，装在自己的手机上没问题；如果要上架应用商店，需要先配置自己的签名密钥，见 [Expo 的说明](https://docs.expo.dev/guides/local-app-production/)。

### 使用说明

1. **创建账单组。** 在 **账单组** 页点 **创建账单组**，起个名字，再添加成员（名字加上 emoji 或彩色字母头像）。也可以直接复制某个群组里的成员。
2. **记账。** 进入账单组，点 **新建账单**。填写名称、日期和总额，再选择 **谁付款了** 和 **谁参与分摊**。默认平均分摊。
3. **调整分摊。** 给任何人填一个自定义金额，剩下的会自动分给其他人。点 **恢复均分** 可以回到平均分摊。付款金额也可以这样调整。
4. **结算。** 账单组页面会显示 **结算**：能把所有人的账清零的最少转账方案。有人真的付了钱后，点 **记录转账**，余额会随之更新。已经记录的转账在 **转账记录** 里查看。
5. **查看每个成员。** 点一个成员，可以看到他付了多少、花了多少，以及他参与的每一笔账单。
6. **复用群组。** 在 **群组** 页保存常用的成员名单（室友、旅行搭子），之后创建账单组时可以直接用。
7. **设置。** 切换浅色/深色主题，切换中文/英文。

#### 可选：AI 记账

1. 从任何提供 **OpenAI 兼容** 对话接口的服务商那里获取一个 API Key。
2. 在 **设置 → AI 服务** 里填写 **API Key**、**接口地址**（例如 `https://api.example.com/v1`）和 **模型** 名称，点 **测试连接**，再点 **保存**。
3. 在账单组里点 **AI 记账**，描述这笔开销，例如「晚饭 120，小明付的，小明、小红、小刚三人平分」。点 **生成草稿**，检查无误后点 **使用草稿**，会在普通的账单编辑页打开，确认后再保存。

API Key 存在设备的安全存储里（iOS 用钥匙串，Android 用 Keystore），只会发送到你填写的接口地址。Splitmate 自己没有任何服务器。

### 项目结构

```
apps/mobile/            React Native（Expo）App
  src/lib/              金额计算、分摊、结算、SQLite 数据访问
  src/screens/          各个页面
  src/components/       通用 UI 组件
  src/services/         AI 草稿请求和安全配置存储
  src/__tests__/        单元测试
docs/offline-mvp.zh-CN.md  产品规则、数据模型、结算算法（中文版）
```

分摊和结算规则的详细说明见 [docs/offline-mvp.zh-CN.md](docs/offline-mvp.zh-CN.md)。
