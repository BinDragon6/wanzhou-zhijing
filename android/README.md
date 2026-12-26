# 万咒之境 · 安卓版

![安卓横屏实机画面](../docs/images/gameplay-mobile.jpg)

可直接前往 **[GitHub Releases](https://github.com/BinDragon6/wanzhou-zhijing/releases/latest)** 下载 `万咒之境.apk`。将 APK 复制到手机，用系统文件管理器打开安装即可。

最低系统版本为 **Android 8.0**，设备需支持 WebGL 2 并安装较新的 Android System WebView。首次启动默认采用「流畅」画质，可在右上角设置中调整。

- 左侧摇杆移动，滑动画面转向。默认选中螺旋丸，点按靶子即可施法；左右滑动底部技能栏换页，点「试招」可原地预览当前法术演示。
- 点左上角地名打开地图，可自由往返「晴风原野」与「裂谷熔城」。游戏在本地保存传送点、设置与 18 页配招。
- 点右上角手掌或麦克风图标启用本地离线识别。应用不申请联网权限；切到后台会自动关闭摄像头与麦克风。
- 在快捷栏页码里可导出或导入 JSON 配招备份。

## 在 Windows 上从源码重新打包

需要 **Node.js 18+**、**JDK 17**、**Android SDK Platform 34** 和 **Build Tools 34.0.0**。配置好 `ANDROID_HOME` 与 `JAVA_HOME` 后，在项目根目录运行：

```powershell
npm ci
./android/build.ps1
```

也可以直接通过参数指定路径：`./android/build.ps1 -Sdk "C:\Android\sdk" -Jdk "C:\JDK\jdk-17"`。

应用包名为 `com.arcana.wanzhou`。签名密钥保存在当前用户目录的 `.android/arcana-play` 下，密码由 Windows DPAPI 保护，不会打入 APK 也不提交至仓库。
