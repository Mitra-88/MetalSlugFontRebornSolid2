import { render } from "@solidjs/web";
import Supported from "./pages/Supported.tsx";
import "./index.css";

render(() => <Supported />, document.getElementById("root")!);
document.getElementById("boot-loader")?.remove();
