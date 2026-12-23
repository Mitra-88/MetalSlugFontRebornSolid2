import { render } from "@solidjs/web";
import Generator from "./pages/Generator.tsx";
import "./index.css";

render(() => <Generator />, document.getElementById("root")!);
document.getElementById("boot-loader")?.remove();
