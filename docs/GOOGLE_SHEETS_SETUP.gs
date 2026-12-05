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
 * Keep the Web App URL private; do not put it in frontend code.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (payload.action !== "createOrder" || !payload.order) {
      return output({ success: false, message: "Invalid request" });
    }
    var order = payload.order;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var orders = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
    var orderItems = ss.getSheetByName("Order Items") || ss.insertSheet("Order Items");
    var orderHeaders = ["Order ID", "Created At", "Status", "Cart Type", "Customer Name", "Phone", "Email", "District", "Area", "Address", "Delivery Area", "Payment Method", "Subtotal", "Delivery Fee", "Total", "Note"];
    var itemHeaders = ["Order ID", "Item ID", "Item Name", "Unit Price", "Quantity", "Line Total"];
    if (orders.getLastRow() === 0) orders.appendRow(orderHeaders);
    if (orderItems.getLastRow() === 0) orderItems.appendRow(itemHeaders);

    var existing = orders.createTextFinder(String(order.orderId)).matchEntireCell(true).findNext();
    if (existing) return output({ success: true, duplicate: true, orderId: order.orderId });

    orders.appendRow([
      order.orderId, order.createdAt, "Pending", order.cartType,
      order.customer.name, order.customer.phone, order.customer.email,
      order.customer.district, order.customer.area, order.customer.address,
      order.deliveryArea, "COD", order.subtotal, "", order.total, order.note
    ]);
    var rows = (order.items || []).map(function(item) {
      return [order.orderId, item.id, nameText(item.name), item.price, item.quantity, item.lineTotal];
    });
    if (rows.length) {
      orderItems.getRange(orderItems.getLastRow() + 1, 1, rows.length, itemHeaders.length).setValues(rows);
    }
    return output({ success: true, orderId: order.orderId });
  } catch (err) {
    return output({ success: false, message: "Could not save order" });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function nameText(value) {
  if (value && typeof value === "object") return value.bn || value.en || JSON.stringify(value);
  return String(value || "");
}

function output(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
