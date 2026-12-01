import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="empty-page">
      <h1>Not found</h1>
      <Link to="/bom">Service BOM</Link>
    </div>
  );
}

export function NotAuthorizedPage() {
  return (
    <div className="empty-page">
      <h1>Not authorized</h1>
      <Link to="/bom">Service BOM</Link>
    </div>
  );
}
