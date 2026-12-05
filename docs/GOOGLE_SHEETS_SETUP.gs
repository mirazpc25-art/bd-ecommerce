/**
 * Digital Point - Google Sheets order receiver + admin order manager
 *
 * Setup:
 * 1. Open the Google Sheet > Extensions > Apps Script.
 * 2. Replace the editor contents with this complete file and Save.
 * 3. Project Settings > Script Properties: ORDER_API_SECRET = same secret as Cloudflare.
 * 4. Deploy > Manage deployments > Edit > New version > Deploy.
 *    Execute as: Me. Who has access: Anyone.
 * 5. Keep GOOGLE_APPS_SCRIPT_URL and ORDER_API_SECRET only in Cloudflare secrets.
 */
function doPost(e) {
  var payload;
  try {
    payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return output({ success: false, message: "Invalid JSON" });
  }

  var expectedKey = PropertiesService.getScriptProperties().getProperty("ORDER_API_SECRET");
  if (!expectedKey || !payload.apiKey || payload.apiKey !== expectedKey) {
    return output({ success: false, message: "Unauthorized" });
  }

  if (payload.action === "createOrder") return createOrder(payload.order);
  if (payload.action === "listOrders") return listOrders();
  if (payload.action === "getDeliverySettings") return getDeliverySettings();
  if (payload.action === "updateDeliverySettings") return updateDeliverySettings(payload.settings);
  if (payload.action === "updateOrderStatus") return updateOrderStatus(payload.orderId, payload.status);
  return output({ success: false, message: "Invalid action" });
}

function createOrder(order) {
  var lock = LockService.getScriptLock();
  try {
    if (!order || !order.orderId || !order.customer || !Array.isArray(order.items) || order.items.length < 1) {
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
      order.deliveryArea, "COD", order.subtotal, Number(order.deliveryFee) || 0, order.total, order.note || ""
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

function getDeliverySettings() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty("DELIVERY_SETTINGS");
    var settings = raw ? JSON.parse(raw) : { insideDhaka: 0, outsideDhaka: 0 };
    return output({ success: true, settings: normalizeDeliverySettings(settings) });
  } catch (err) {
    return output({ success: false, message: "Could not read delivery settings" });
  }
}

function updateDeliverySettings(settings) {
  try {
    var normalized = normalizeDeliverySettings(settings);
    if (!normalized) return output({ success: false, message: "Invalid delivery fees" });
    PropertiesService.getScriptProperties().setProperty("DELIVERY_SETTINGS", JSON.stringify(normalized));
    return output({ success: true, settings: normalized });
  } catch (err) {
    return output({ success: false, message: "Could not save delivery settings" });
  }
}

function normalizeDeliverySettings(settings) {
  if (!settings || typeof settings !== "object") return null;
  var inside = Number(settings.insideDhaka);
  var outside = Number(settings.outsideDhaka);
  if (!Number.isFinite(inside) || !Number.isFinite(outside) ||
      inside < 0 || outside < 0 || inside > 100000 || outside > 100000) return null;
  return { insideDhaka: Math.round(inside), outsideDhaka: Math.round(outside) };
}

function listOrders() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return output({ success: false, message: "Spreadsheet not connected" });
    var ordersSheet = ss.getSheetByName("Orders");
    if (!ordersSheet || ordersSheet.getLastRow() < 2) return output({ success: true, orders: [] });

    var orderRows = ordersSheet.getRange(2, 1, ordersSheet.getLastRow() - 1, 16).getValues();
    var itemSheet = ss.getSheetByName("Order Items");
    var itemRows = itemSheet && itemSheet.getLastRow() > 1
      ? itemSheet.getRange(2, 1, itemSheet.getLastRow() - 1, 6).getValues() : [];
    var itemsByOrder = {};
    itemRows.forEach(function(row) {
      var key = String(row[0]);
      if (!itemsByOrder[key]) itemsByOrder[key] = [];
      itemsByOrder[key].push({
        id: String(row[1]), name: String(row[2]), price: Number(row[3]) || 0,
        quantity: Number(row[4]) || 0, lineTotal: Number(row[5]) || 0
      });
    });

    var orders = orderRows.map(function(row) {
      var id = String(row[0]);
      return {
        orderId: id,
        createdAt: dateValue(row[1]),
        status: String(row[2] || "Pending"),
        cartType: String(row[3] || "product"),
        customer: {
          name: String(row[4] || ""), phone: String(row[5] || ""),
          email: String(row[6] || ""), district: String(row[7] || ""),
          area: String(row[8] || ""), address: String(row[9] || "")
        },
        deliveryArea: String(row[10] || ""),
        paymentMethod: String(row[11] || "COD"),
        subtotal: Number(row[12]) || 0,
        deliveryFee: row[13] === "" ? null : Number(row[13]),
        total: Number(row[14]) || 0,
        note: String(row[15] || ""),
        items: itemsByOrder[id] || []
      };
    }).reverse();
    return output({ success: true, orders: orders });
  } catch (err) {
    return output({ success: false, message: "Could not read orders" });
  }
}

function updateOrderStatus(orderId, status) {
  var allowed = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
  var lock = LockService.getScriptLock();
  try {
    if (!orderId || allowed.indexOf(status) === -1) return output({ success: false, message: "Invalid order status" });
    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss && ss.getSheetByName("Orders");
    if (!sheet || sheet.getLastRow() < 2) return output({ success: false, message: "Order not found" });
    var finder = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
      .createTextFinder(String(orderId)).matchEntireCell(true).findNext();
    if (!finder) return output({ success: false, message: "Order not found" });
    sheet.getRange(finder.getRow(), 3).setValue(status);
    return output({ success: true, orderId: String(orderId), status: status });
  } catch (err) {
    return output({ success: false, message: "Could not update order" });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function dateValue(value) {
  if (value instanceof Date) return value.toISOString();
  return value ? String(value) : "";
}

function nameText(value) {
  if (value && typeof value === "object") return value.bn || value.en || JSON.stringify(value);
  return String(value || "");
}

function output(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
