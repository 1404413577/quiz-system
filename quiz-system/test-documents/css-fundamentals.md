# CSS 基础教程

CSS（Cascading Style Sheets，层叠样式表）是用于描述 HTML 文档样式的语言。

## 1. CSS 语法

CSS 规则由选择器和声明块组成：

```css
selector {
  property: value;
  property: value;
}
```

### 示例
```css
h1 {
  color: blue;
  font-size: 24px;
}
```

## 2. CSS 选择器

### 基本选择器

#### 元素选择器
```css
p {
  color: red;
}
```

#### 类选择器
```css
.highlight {
  background-color: yellow;
}
```

#### ID 选择器
```css
#header {
  background-color: navy;
}
```

#### 通用选择器
```css
* {
  margin: 0;
  padding: 0;
}
```

### 组合选择器

#### 后代选择器
```css
div p {
  color: green;
}
```

#### 子选择器
```css
div > p {
  font-weight: bold;
}
```

#### 相邻兄弟选择器
```css
h1 + p {
  margin-top: 0;
}
```

#### 通用兄弟选择器
```css
h1 ~ p {
  color: gray;
}
```

### 属性选择器

```css
/* 具有 title 属性的元素 */
[title] {
  border: 1px solid black;
}

/* title 属性值为 "example" 的元素 */
[title="example"] {
  color: blue;
}

/* title 属性值以 "ex" 开头的元素 */
[title^="ex"] {
  font-weight: bold;
}

/* title 属性值以 "le" 结尾的元素 */
[title$="le"] {
  text-decoration: underline;
}

/* title 属性值包含 "amp" 的元素 */
[title*="amp"] {
  background-color: yellow;
}
```

### 伪类选择器

```css
/* 链接状态 */
a:link { color: blue; }
a:visited { color: purple; }
a:hover { color: red; }
a:active { color: orange; }

/* 结构伪类 */
p:first-child { font-weight: bold; }
p:last-child { margin-bottom: 0; }
p:nth-child(2n) { background-color: #f0f0f0; }
p:nth-child(odd) { background-color: #e0e0e0; }

/* 表单伪类 */
input:focus { border-color: blue; }
input:disabled { opacity: 0.5; }
input:checked + label { font-weight: bold; }
```

### 伪元素选择器

```css
/* 首字母 */
p::first-letter {
  font-size: 2em;
  font-weight: bold;
}

/* 首行 */
p::first-line {
  color: blue;
}

/* 前置内容 */
h1::before {
  content: "★ ";
  color: gold;
}

/* 后置内容 */
h1::after {
  content: " ★";
  color: gold;
}
```

## 3. 盒模型

CSS 盒模型包括：
- **Content（内容）**: 元素的实际内容
- **Padding（内边距）**: 内容与边框之间的空间
- **Border（边框）**: 围绕内边距和内容的边框
- **Margin（外边距）**: 边框外的空间

```css
.box {
  width: 200px;
  height: 100px;
  padding: 20px;
  border: 2px solid black;
  margin: 10px;
}
```

### 盒模型类型

```css
/* 标准盒模型 */
.standard-box {
  box-sizing: content-box;
}

/* IE 盒模型 */
.ie-box {
  box-sizing: border-box;
}
```

## 4. 布局

### Display 属性

```css
/* 块级元素 */
.block {
  display: block;
}

/* 行内元素 */
.inline {
  display: inline;
}

/* 行内块元素 */
.inline-block {
  display: inline-block;
}

/* 隐藏元素 */
.hidden {
  display: none;
}
```

### Position 属性

```css
/* 静态定位（默认） */
.static {
  position: static;
}

/* 相对定位 */
.relative {
  position: relative;
  top: 10px;
  left: 20px;
}

/* 绝对定位 */
.absolute {
  position: absolute;
  top: 0;
  right: 0;
}

/* 固定定位 */
.fixed {
  position: fixed;
  bottom: 0;
  right: 0;
}

/* 粘性定位 */
.sticky {
  position: sticky;
  top: 0;
}
```

### Flexbox 布局

```css
.flex-container {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: row;
  flex-wrap: wrap;
}

.flex-item {
  flex: 1;
  flex-grow: 1;
  flex-shrink: 1;
  flex-basis: auto;
}
```

### Grid 布局

```css
.grid-container {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-rows: auto 1fr auto;
  grid-gap: 20px;
}

.grid-item {
  grid-column: 1 / 3;
  grid-row: 2 / 4;
}
```

## 5. 响应式设计

### 媒体查询

```css
/* 移动设备 */
@media screen and (max-width: 768px) {
  .container {
    width: 100%;
    padding: 10px;
  }
}

/* 平板设备 */
@media screen and (min-width: 769px) and (max-width: 1024px) {
  .container {
    width: 90%;
  }
}

/* 桌面设备 */
@media screen and (min-width: 1025px) {
  .container {
    width: 1200px;
    margin: 0 auto;
  }
}
```

### 流式布局

```css
.fluid-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.fluid-column {
  width: 50%;
  float: left;
}
```

## 6. 动画和过渡

### 过渡

```css
.transition-element {
  transition: all 0.3s ease-in-out;
}

.transition-element:hover {
  transform: scale(1.1);
  opacity: 0.8;
}
```

### 动画

```css
@keyframes slideIn {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(0);
  }
}

.animated-element {
  animation: slideIn 0.5s ease-out;
}
```

这些是 CSS 的基础知识，掌握这些概念可以帮助您创建美观和响应式的网页设计。
