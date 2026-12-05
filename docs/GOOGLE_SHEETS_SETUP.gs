/**
 * Digital Point - Google Sheets order receiver
 *
 * Setup:
 * 1. Open the Google Sheet > Extensions > Apps Script.
 * 2. Replace the editor contents with this file and Save.
 * 3. In Apps Script: Project Settings > Script Properties > Add script property.
 *    Property: ORDER_API_SECRET
 *    Value: use the exact same long random secret stored in Cloudflare.
 * 4. Deploy > Manage deployments > Edit (pencil) > New version > Deploy.
 *    Execute as: Me. Who has access: Anyone.
 * 5. In Cloudflare Pages > Settings > Variables and Secrets, add:
 *    GOOGLE_APPS_SCRIPT_URL (Secret) = your Web App URL
 *    ORDER_API_SECRET (Secret) = the same long random secret as Script Properties
 * 6. Redeploy the Cloudflare Pages project after saving the secrets.
 *
 * Never put either secret in frontend code or commit them to GitHub.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var expectedKey = PropertiesService.getScriptProperties().getProperty("ORDER_API_SECRET");
    if (!expectedKey || !payload.apiKey || payload.apiKey !== expectedKey) {
      return output({ success: false, message: "Unauthorized" });
    }
    if (payload.action !== "createOrder" || !payload.order) {
      return output({ success: false, message: "Invalid request" });
    }

    var order = payload.order;
    if (!order.orderId || !order.customer || !Array.isArray(order.items) || order.items.length < 1) {
      return output({ success: false, message: "Incomplete order" });
    }

    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return output({ success: false, message: "Spreadsheet not connected" });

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
      order.customer.name, order.customer.phone, order.customer.email || "",
      order.customer.district || "", order.customer.area || "", order.customer.address,
      order.deliveryArea, "COD", order.subtotal, "", order.total, order.note || ""
    ]);

    var rows = order.items.map(function(item) {
      return [order.orderId, item.id, nameText(item.name), item.price, item.quantity, item.lineTotal];
    });
    orderItems.getRange(orderItems.getLastRow() + 1, 1, rows.length, itemHeaders.length).setValues(rows);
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
