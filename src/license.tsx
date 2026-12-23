import { render } from "@solidjs/web";
import License from "./pages/License.tsx";
import "./index.css";

render(() => <License />, document.getElementById("root")!);
document.getElementById("boot-loader")?.remove();
