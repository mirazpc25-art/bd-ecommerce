/**
 * Digital Point - Google Sheets order receiver
 *
 * Setup:
 * 1. Create a Google Sheet and open Extensions > Apps Script.
 * 2. Replace the editor contents with this file.
 * 3. Save, then Deploy > New deployment > Web app.
 * 4. Execute as: Me. Who has access: Anyone.
 * 5. Copy the Web app URL into Cloudflare Pages > Settings > Variables and Secrets
 *    as GOOGLE_APPS_SCRIPT_URL (Secret), then redeploy.
 *
 * This script only accepts the createOrder action from the Cloudflare endpoint.
 * Keep the Web App URL private; do not put it in frontend code.
 */
function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (payload.action !== "createOrder" || !payload.order) {
      return output({ success: false, message: "Invalid request" });
    }
    var order = payload.order;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
    var headers = ["Order ID", "Created At", "Status", "Cart Type", "Customer Name", "Phone", "Email", "District", "Area", "Address", "Delivery Area", "Payment Method", "Subtotal", "Delivery Fee", "Total", "Note", "Items JSON"];
    if (sheet.getLastRow() === 0) sheet.appendRow(headers);
    var existing = sheet.createTextFinder(String(order.orderId)).matchEntireCell(true).findNext();
    if (existing) return output({ success: true, duplicate: true, orderId: order.orderId });

    sheet.appendRow([
      order.orderId, order.createdAt, "Pending", order.cartType,
      order.customer.name, order.customer.phone, order.customer.email,
      order.customer.district, order.customer.area, order.customer.address,
      order.deliveryArea, "COD", order.subtotal, "", order.total,
      order.note, JSON.stringify(order.items)
    ]);
    return output({ success: true, orderId: order.orderId });
  } catch (err) {
    return output({ success: false, message: "Could not save order" });
  }
}

function output(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
