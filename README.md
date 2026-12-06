# IELTS 6.5 闯关学习网页 (PWA)

支持 **手机 / iPad / 电脑** 三端使用，支持 **地铁离线背词** 与 **GitHub 免费云同步**。

## 1. 免费部署到 GitHub Pages（让手机/iPad/电脑都能打开）
1. 登录你的 GitHub，新建一个仓库（例如 `ielts-app`，可设为 Public 或 Private）。
2. 把本文件夹里的 `index.html`、`app.js`、`words.js`、`manifest.json`、`sw.js`、`icon.svg` 上传到仓库根目录。
3. 打开仓库的 **Settings → Pages**，在 **Build and deployment** 里选 **Deploy from a branch** → 选择 `main` 分支 `/ (root)`，点击 Save。
4. 等约 1 分钟，页面上方会出现网址 `https://你的用户名.github.io/ielts-app/`。

## 2. 添加到手机 / iPad 主屏幕（像原生 App 一样离线用）
- **iPhone / iPad (Safari)**：打开上面的网址 → 点底部/顶部的「分享」图标 → **添加到主屏幕**。
- **Android (Chrome / Edge)**：打开网址 → 右上角菜单 → **安装应用 / 添加到主屏幕**。
- **电脑 (Chrome / Edge)**：地址栏右侧直接点 **安装图标** 即可变成独立桌面窗口。

## 3. 三端进度云同步（免费 GitHub Gist）
1. 在 GitHub 右上角头像 → **Settings → Developer settings → Personal access tokens → Tokens (classic)** → **Generate new token (classic)**。
2. 勾选 `gist` 权限，生成后复制 `ghp_...` 开头的 Token。
3. 在本网页的 **「设置 → 多设备云同步」** 填入同一个 Token，即可在手机、iPad、电脑之间一键上传/拉取进度。
