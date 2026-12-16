/* 嵌入用组件：把 SafeFlow 放进宿主应用（如 ATLAS）的任意容器里。
   容器需要有确定的宽高；SafeFlow 会铺满它，不读写地址栏、不改页面标题。 */
import React from 'react';
import App from './app.jsx';

export function SafeFlowTwin(props) {
  return <App {...props} embedded />;
}
