import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadNotifications();
    loadUnreadCount();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const response = await api.client.get("/notification/list");
      setNotifications(response.data);
    } catch (error) {
      console.error("加载通知失败", error);
    } finally {
      setLoading(false);
    }
  };

  const loadUnreadCount = async () => {
    try {
      const response = await api.client.get("/notification/unread-count");
      setUnreadCount(response.data.unread_count);
    } catch (error) {
      console.error("加载未读数量失败", error);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await api.client.post(`/notification/read/${notificationId}`);
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      loadUnreadCount();
    } catch (error) {
      console.error("标记已读失败", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.client.post("/notification/read-all");
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("标记全部已读失败", error);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "signal": return "📊";
      case "trade": return "💰";
      case "system": return "⚙️";
      default: return "📢";
    }
  };

  const renderItem = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[styles.card, !item.is_read && styles.cardUnread]}
      onPress={() => handleMarkAsRead(item.id)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.icon}>{getTypeIcon(item.type)}</Text>
        <View style={styles.content}>
          <Text style={[styles.title, !item.is_read && styles.titleUnread]}>{item.title}</Text>
          <Text style={styles.body}>{item.body}</Text>
          <Text style={styles.time}>
            {new Date(item.created_at).toLocaleString()}
          </Text>
        </View>
        {!item.is_read && <View style={styles.unreadDot} />}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>消息中心</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllAsRead}>
            <Text style={styles.markAllRead}>全部已读</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>暂无消息</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 17, fontWeight: "600", color: colors.textPrimary },
  markAllRead: { color: colors.primary, fontSize: 14 },
  loader: { flex: 1, justifyContent: "center" },
  list: { padding: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardUnread: { borderLeftWidth: 3, borderLeftColor: colors.primary },
  cardHeader: { flexDirection: "row", alignItems: "flex-start" },
  icon: { fontSize: 24, marginRight: 12 },
  content: { flex: 1 },
  title: { fontSize: 15, color: colors.textPrimary, marginBottom: 4 },
  titleUnread: { fontWeight: "600" },
  body: { fontSize: 13, color: colors.textSecondary, marginBottom: 8, lineHeight: 18 },
  time: { fontSize: 12, color: colors.textHint },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 4,
  },
  empty: { alignItems: "center", padding: 32 },
  emptyText: { color: colors.textHint },
});
