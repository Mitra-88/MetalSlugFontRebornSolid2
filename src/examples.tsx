import { render } from "@solidjs/web";
import Examples from "./pages/Examples.tsx";
import "./index.css";

render(() => <Examples />, document.getElementById("root")!);
document.getElementById("boot-loader")?.remove();
