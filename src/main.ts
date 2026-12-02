/// <reference types="vite/client" />
import "./style.css";
import { hasMoves, moveBoard, spawnTile, type Direction } from "./games/2048/engine";
import { Chess, type Square } from "chess.js";

import { games, type Game } from "./games/catalog";

