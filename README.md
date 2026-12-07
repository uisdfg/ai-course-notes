# Paper AI · 人工智能课程笔记

一个可以直接部署到 GitHub Pages 的纯静态笔记网站。无需服务器、数据库或安装依赖。

## 已实现的功能

- 新建、编辑、删除、复制和收藏课程笔记
- 按课程分类筛选，按标题、正文和标签搜索
- 横线、方格、点阵、空白、米色、深色 6 种纸张
- 自定义纸张底色、页面宽度、字号和行距
- 黑体、宋体、楷体、仿宋、圆体、等宽、思源宋体等字体选择
- 支持输入本机已安装的字体名称
- 粗体、斜体、下划线、标题、列表、引用、代码块、链接等格式
- 自动保存在当前浏览器，离开页面前无需手动保存
- JSON 完整备份、导入恢复、单篇导出
- 打印或导出为 PDF
- 手机、平板和桌面端响应式布局
- 支持安装为网页应用并离线打开

## 上传到 GitHub Pages

1. 登录 GitHub，新建一个公开仓库，例如 `ai-course-notes`。
2. 选择 **Add file → Upload files**。
3. 把本文件夹内的所有文件上传到仓库根目录：

   ```text
   index.html
   styles.css
   app.js
   sw.js
   favicon.svg
   icon-192.png
   icon-512.png
   manifest.webmanifest
   .nojekyll
   ```

   注意：上传的是这些文件本身，不要再套一层 `ai-course-notes` 文件夹。

4. 点击 **Commit changes** 保存。
5. 打开仓库的 **Settings → Pages**。
6. 在 **Build and deployment** 中选择 **Deploy from a branch**。
7. 分支选择 `main`，目录选择 `/(root)`，然后保存。
8. 等待约 1–3 分钟，页面顶部会出现网站地址，通常为：

   ```text
   https://你的GitHub用户名.github.io/ai-course-notes/
   ```

## 笔记保存在哪里

这是静态网站，笔记数据保存在当前浏览器的 `localStorage` 中，不会自动写回 GitHub 仓库。

- 同一个浏览器、同一个网站地址会持续保留笔记。
- 清除浏览器网站数据后，笔记也会被清除。
- 换浏览器或换电脑不会自动同步。
- 请定期点击左下角 **备份**，导出一个 JSON 文件保存。
- 在新设备打开网站后，点击 **导入** 即可恢复。

## 本地查看

直接双击 `index.html` 就能使用。若要测试离线缓存，请通过本地服务器打开，例如使用 VS Code 的 Live Server。

## 自定义

- 网站名称和初始笔记：在 `app.js` 中修改 `STORAGE_KEY` 附近的内容。
- 默认课程分类：修改 `DEFAULT_CATEGORIES`。
- 纸张与字体：修改 `DEFAULT_APPEARANCE` 或右侧设置面板。
- 页面主色：修改 `styles.css` 顶部的 CSS 变量。

修改文件后，GitHub Pages 会在提交后自动重新发布。
