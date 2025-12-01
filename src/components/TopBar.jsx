import React, { useState } from "react";
import {
  AppBar, Toolbar, Typography, Box, InputBase, IconButton,
  Badge, Avatar, Menu, MenuItem, ListItemIcon, ListItemText, Divider,
  Paper, List, ListItem, ListItemButton
} from "@mui/material";
import {
  ShoppingCart, Search, Person, Receipt, Logout
} from "@mui/icons-material";

import { useCart } from "../hook/useCart";
import { useAuth } from "../hook/useAuth";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function ChristmasTopbar() {
  const navigate = useNavigate();
  const { cartItems } = useCart();
  const { user, logoutUser } = useAuth();

  const [anchorEl, setAnchorEl] = useState(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);

  const uniqueCount = cartItems.length;
  const open = Boolean(anchorEl);

  const handleSearchEnter = async (e) => {
    if (e.key !== "Enter") return;

    if (!searchKeyword.trim()) {
      setSuggestions([]);
      setShowSuggest(false);
      return;
    }

    try {
      const res = await api.get(`/product/find?keyword=${encodeURIComponent(searchKeyword.trim())}`);

      if (res.data.status === 200) {
        setSuggestions(res.data.result);
        setShowSuggest(true);
      }
    } catch (err) {
      console.error("Search error:", err);
      setSuggestions([]);
      setShowSuggest(true);
    }
  };

  const handleSelectProduct = (id) => {
    setShowSuggest(false);
    setSearchKeyword("");
    navigate(`/ebook/${id}`);
  };

  const handleLogout = () => {
    setAnchorEl(null);
    logoutUser();
  };

  return (
    <>
      {/* CSS Animation cho hiệu ứng Giáng sinh */}
      <style>
        {`
          @keyframes snowfall {
            0% { transform: translateY(-10px); opacity: 1; }
            100% { transform: translateY(600px); opacity: 0.3; }
          }

          @keyframes twinkle {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
          }

          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }

          @keyframes shake {
            0%, 100% { transform: rotate(0deg); }
            25% { transform: rotate(-5deg); }
            75% { transform: rotate(5deg); }
          }

          .snowflake {
            position: fixed;
            top: -10px;
            color: white;
            font-size: 1.5rem;
            animation: snowfall linear infinite;
            z-index: 1;
            pointer-events: none;
          }

          .santa {
            animation: bounce 2s ease-in-out infinite;
            display: inline-block;
          }

          .gift {
            animation: shake 1s ease-in-out infinite;
            display: inline-block;
          }

          .star {
            animation: twinkle 1.5s ease-in-out infinite;
          }

          

          @keyframes lights {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
          }
        `}
      </style>

      {/* Tuyết rơi */}
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className="snowflake"
          style={{
            left: `${Math.random() * 100}%`,
            animationDuration: `${Math.random() * 3 + 5}s`,
            animationDelay: `${Math.random() * 10}s`,
          }}
        >
          ❄❄️
        </div>
      ))}

      <AppBar 
        position="sticky" 
        sx={{ 
          background: "linear-gradient(135deg, #c41e3a 0%, #165b33 100%)",
          color: "white",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          position: "relative",
          overflow: "visible"
        }}
      >

        <Toolbar sx={{ justifyContent: "space-between", position: "relative", py: 1, zIndex: 1 }}>
          
          {/* Logo với ông già Noel */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <span className="santa" style={{ fontSize: "2rem" }}>🎅</span>
            <Typography
              variant="h5"
              fontWeight="bold"
              sx={{ 
                cursor: "pointer",
                textShadow: "2px 2px 4px rgba(0,0,0,0.3)",
                fontFamily: "'Mountains of Christmas', cursive"
              }}
              onClick={() => navigate("/")}
            >
              FAHASE
            </Typography>
            <span className="star" style={{ fontSize: "1.5rem" }}>⭐</span>
          </Box>

          {/* Search Bar - Giáng sinh */}
          <Box sx={{ position: "relative", width: "50%" }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                bgcolor: "rgba(255,255,255,0.95)",
                borderRadius: 3,
                px: 2,
                border: "3px solid #FFD700",
                boxShadow: "0 0 20px rgba(255,215,0,0.5)"
              }}
            >
              <Search sx={{ mr: 1, color: "#c41e3a" }} />
              <InputBase
                fullWidth
                placeholder="🎄Tìm sách trong Lễ Giáng sinh nào..."
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setShowSuggest(false); 
                }}
                onKeyDown={handleSearchEnter}
                sx={{ color: "#165b33", fontWeight: 500 }}
              />
              <span style={{ fontSize: "1.5rem" }}>☃️</span>
            </Box>

            {/* Search Dropdown */}
            {showSuggest && (
              <Paper
                elevation={8}
                sx={{
                  position: "absolute",
                  top: 50,
                  width: "100%",
                  zIndex: 9999,
                  maxHeight: 300,
                  overflowY: "auto",
                  borderRadius: 2,
                  border: "2px solid #FFD700",
                  background: "linear-gradient(to bottom, #fff, #f0f8f0)"
                }}
              >
                {suggestions.length > 0 ? (
                  <List>
                    {suggestions.map((item) => (
                      <ListItem disablePadding key={item._id}>
                        <ListItemButton 
                          onClick={() => handleSelectProduct(item._id)}
                          sx={{ 
                            "&:hover": { 
                              bgcolor: "rgba(196, 30, 58, 0.1)" 
                            }
                          }}
                        >
                          <span style={{ marginRight: 8 }}>🎁</span>
                          <ListItemText
                            primary={item.title}
                            secondary={`${item.price.toLocaleString()} ₫`}
                          />
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Box sx={{ p: 2, textAlign: "center", color: "#c41e3a" }}>
                    🎄 Không có kết quả
                  </Box>
                )}
              </Paper>
            )}
          </Box>

          {/* RIGHT ZONE với icon Giáng sinh */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            {/* Tuần lộc & Giỏ hàng */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <span style={{ fontSize: "1.5rem" }}>🦌</span>
              <IconButton 
                onClick={() => navigate("/cart")}
                sx={{ 
                  color: "white",
                  bgcolor: "rgba(255,255,255,0.1)",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.2)" }
                }}
              >
                <Badge 
                  badgeContent={uniqueCount} 
                  sx={{
                    "& .MuiBadge-badge": {
                      bgcolor: "#FFD700",
                      color: "#c41e3a",
                      fontWeight: "bold"
                    }
                  }}
                >
                  <ShoppingCart />
                </Badge>
              </IconButton>
            </Box>

            {user ? (
              <>
                <IconButton 
                  onClick={(e) => setAnchorEl(e.currentTarget)}
                  sx={{
                    border: "2px solid #FFD700",
                    "&:hover": { transform: "scale(1.1)" },
                    transition: "transform 0.2s"
                  }}
                >
                  <Avatar 
                    src={user.photo_url} 
                    alt={user.display_name}
                    sx={{ bgcolor: "#FFD700", color: "#c41e3a" }}
                  >
                    🎅
                  </Avatar>
                </IconButton>

                <Menu
                  anchorEl={anchorEl}
                  open={open}
                  onClose={() => setAnchorEl(null)}
                  PaperProps={{ 
                    sx: { 
                      minWidth: 250, 
                      borderRadius: 2,
                      border: "2px solid #c41e3a",
                      background: "linear-gradient(to bottom, #fff, #ffe6e6)"
                    } 
                  }}
                >
                  <Box sx={{ px: 2, py: 1.5 }}>
                    <Typography fontWeight="bold" sx={{ color: "#c41e3a" }}>
                      🎅 {user.display_name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {user.email}
                    </Typography>
                  </Box>
                  <Divider sx={{ borderColor: "#FFD700" }} />

                  <MenuItem onClick={() => { setAnchorEl(null); navigate("/profile?tab=info"); }}>
                    <ListItemIcon><Person sx={{ color: "#165b33" }} /></ListItemIcon>
                    <ListItemText>Thông tin cá nhân</ListItemText>
                  </MenuItem>

                  <MenuItem onClick={() => { setAnchorEl(null); navigate("/profile?tab=orders"); }}>
                    <ListItemIcon><Receipt sx={{ color: "#165b33" }} /></ListItemIcon>
                    <ListItemText> Đơn hàng</ListItemText>
                  </MenuItem>

                  <Divider sx={{ borderColor: "#ff0505ff" }} />

                  <MenuItem onClick={handleLogout}>
                    <ListItemIcon><Logout color="error" /></ListItemIcon>
                    <ListItemText><Typography color="error">Đăng xuất</Typography></ListItemText>
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <IconButton 
                color="primary" 
                onClick={() => navigate("/login")}
                sx={{ 
                  color: "white",
                  bgcolor: "rgba(255,255,255,0.1)",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.2)" }
                }}
              >
                <Person />
              </IconButton>
            )}
          </Box>
        </Toolbar>
      </AppBar>
    </>
  );
}