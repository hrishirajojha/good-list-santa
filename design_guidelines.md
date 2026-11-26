{
  "project": {
    "name": "Secret Santa",
    "visual_personality": [
      "luxurious",
      "cosy",
      "handmade Christmas scrapbook",
      "witty office banter (never mean)",
      "tactile materials: velvet, lace, parchment, wax, knit"
    ],
    "app_type": "mobile_web_app",
    "success_actions": [
      "Enter app from intro",
      "Create/join group",
      "Complete quiz",
      "Draw names",
      "Add wishlist",
      "Judge a gift + share verdict"
    ]
  },

  "brand_constraints_user_specified": {
    "palette_locked": {
      "velvet_burgundy": "#5A0B16",
      "candy_red": "#C41E3A",
      "pine": "#1F4A33",
      "fairy_gold": "#E8B64C",
      "snow_cream": "#FBF4EA",
      "blush": "#F4C9D1",
      "ink": "#3A0A12"
    },
    "fonts_locked": {
      "display_script": "Pinyon Script",
      "serif_ui": "Fraunces (400, 800, italic)",
      "mono_labels": "DM Mono"
    },
    "textures_locked": {
      "dark_sections": [
        "/textures/velvet-burgundy.png",
        "/textures/gold-sparkles.svg"
      ],
      "group_pages": ["/textures/velvet-green.png"],
      "light_pages": ["/textures/bows-and-candy-canes.svg"],
      "accents": [
        "/textures/tartan.png",
        "/textures/gingham.png",
        "/textures/fair-isle-knit.png",
        "/textures/cross-stitch-quilt.png",
        "/textures/velvet-checker.png"
      ]
    },
    "imagery_locked": {
      "santa_cutout": "/images/santa-cutout.png"
    }
  },

  "design_tokens": {
    "css_custom_properties": {
      "instructions": "Add these to /app/frontend/src/index.css inside @layer base :root (and optionally .dark if you ever add it). Keep palette exactly as specified; only derive alpha variants.",
      "tokens": {
        "--ss-burgundy": "#5A0B16",
        "--ss-red": "#C41E3A",
        "--ss-pine": "#1F4A33",
        "--ss-gold": "#E8B64C",
        "--ss-cream": "#FBF4EA",
        "--ss-blush": "#F4C9D1",
        "--ss-ink": "#3A0A12",

        "--ss-cream-ink": "#2A070D",
        "--ss-ink-70": "rgba(58, 10, 18, 0.70)",
        "--ss-ink-40": "rgba(58, 10, 18, 0.40)",
        "--ss-gold-35": "rgba(232, 182, 76, 0.35)",
        "--ss-gold-18": "rgba(232, 182, 76, 0.18)",
        "--ss-red-18": "rgba(196, 30, 58, 0.18)",
        "--ss-pine-18": "rgba(31, 74, 51, 0.18)",

        "--ss-radius-card": "22px",
        "--ss-radius-pill": "999px",
        "--ss-radius-soft": "14px",

        "--ss-shadow-card": "0 18px 40px rgba(58, 10, 18, 0.18)",
        "--ss-shadow-lift": "0 22px 60px rgba(58, 10, 18, 0.22)",
        "--ss-shadow-glow-gold": "0 0 0 1px rgba(232, 182, 76, 0.35), 0 0 28px rgba(232, 182, 76, 0.22)",

        "--ss-focus-ring": "0 0 0 3px rgba(232, 182, 76, 0.35), 0 0 0 6px rgba(196, 30, 58, 0.18)",

        "--ss-stitch": "rgba(58, 10, 18, 0.35)",
        "--ss-stitch-light": "rgba(251, 244, 234, 0.55)",

        "--ss-grid-max": "1120px",
        "--ss-gutter": "16px"
      }
    },

    "typography": {
      "google_fonts_import": {
        "instructions": "In public/index.html add <link> tags for these families (CRA).",
        "families": [
          "Pinyon Script:400",
          "Fraunces:ital,wght@0,400;0,800;1,400;1,800",
          "DM Mono:wght@400;500"
        ]
      },
      "font_usage": {
        "h1_display": "Pinyon Script",
        "h2_h3_ui": "Fraunces 800",
        "body": "Fraunces 400",
        "emphasis": "Fraunces italic",
        "micro_labels": "DM Mono"
      },
      "tailwind_text_hierarchy": {
        "h1": "text-4xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-tight",
        "h2": "text-base md:text-lg text-[color:var(--ss-ink-70)]",
        "body": "text-sm md:text-base leading-relaxed",
        "small": "text-xs md:text-sm font-mono tracking-wide"
      }
    }
  },

  "layout_system": {
    "grid": {
      "container": "mx-auto w-full max-w-[var(--ss-grid-max)] px-4 sm:px-6",
      "section_spacing": "py-10 sm:py-14",
      "card_spacing": "p-5 sm:p-6",
      "bento": "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    },
    "intro_overlap_rule": {
      "instructions": "Landing intro is pinned 560vh; home overlaps end with margin-top:-40vh and transitions into velvet. Keep overlap as layout contract.",
      "home_overlap_class": "-mt-[40vh]"
    }
  },

  "component_library": {
    "primary": "shadcn/ui (already in /app/frontend/src/components/ui)",
    "component_paths": {
      "button": "/app/frontend/src/components/ui/button.jsx",
      "card": "/app/frontend/src/components/ui/card.jsx",
      "dialog": "/app/frontend/src/components/ui/dialog.jsx",
      "alert_dialog": "/app/frontend/src/components/ui/alert-dialog.jsx",
      "input": "/app/frontend/src/components/ui/input.jsx",
      "textarea": "/app/frontend/src/components/ui/textarea.jsx",
      "select": "/app/frontend/src/components/ui/select.jsx",
      "calendar": "/app/frontend/src/components/ui/calendar.jsx",
      "progress": "/app/frontend/src/components/ui/progress.jsx",
      "tabs": "/app/frontend/src/components/ui/tabs.jsx",
      "sheet": "/app/frontend/src/components/ui/sheet.jsx",
      "navigation_menu": "/app/frontend/src/components/ui/navigation-menu.jsx",
      "sonner": "/app/frontend/src/components/ui/sonner.jsx"
    }
  },

  "global_css_recipes": {
    "instructions": "Create a small global stylesheet section in index.css under @layer components for these utility classes. Use them via className in .js components.",

    "textures": {
      "velvet_burgundy_section": {
        "class": "ss-velvet-burgundy",
        "css": ".ss-velvet-burgundy{background-color:var(--ss-burgundy);background-image:url('/textures/velvet-burgundy.png'),url('/textures/gold-sparkles.svg');background-size:420px 420px,900px auto;background-repeat:repeat,repeat; background-blend-mode:multiply,screen; color:var(--ss-cream);}\n"
      },
      "velvet_green_section": {
        "class": "ss-velvet-green",
        "css": ".ss-velvet-green{background-color:var(--ss-pine);background-image:url('/textures/velvet-green.png');background-size:420px 420px;background-repeat:repeat;color:var(--ss-cream);}\n"
      },
      "light_scrapbook_section": {
        "class": "ss-scrapbook-light",
        "css": ".ss-scrapbook-light{background-color:var(--ss-cream);background-image:url('/textures/bows-and-candy-canes.svg');background-size:720px auto;background-repeat:repeat;color:var(--ss-ink);}\n"
      },
      "header_band_knit": {
        "class": "ss-knit-band",
        "css": ".ss-knit-band{background-image:url('/textures/fair-isle-knit.png');background-size:520px auto;background-repeat:repeat; border-bottom:1px solid rgba(232,182,76,0.25);}\n"
      },
      "thin_divider_quilt": {
        "class": "ss-quilt-divider",
        "css": ".ss-quilt-divider{height:10px;background-image:url('/textures/cross-stitch-quilt.png');background-size:520px auto;background-repeat:repeat;opacity:0.9;}\n"
      }
    },

    "lace_card": {
      "class": "ss-lace-card",
      "css": ".ss-lace-card{position:relative;background:var(--ss-cream);border-radius:var(--ss-radius-card);box-shadow:var(--ss-shadow-card);color:var(--ss-ink);}\n.ss-lace-card::before{content:'';position:absolute;inset:-10px;pointer-events:none;border-radius:calc(var(--ss-radius-card) + 10px);background:radial-gradient(circle at 10px 10px, transparent 9px, rgba(58,10,18,0.10) 10px, rgba(58,10,18,0.10) 11px, transparent 12px) 0 0/22px 22px;opacity:0.55;filter:blur(0.2px);}/* lace scallop illusion */\n.ss-lace-card::after{content:'';position:absolute;inset:12px;pointer-events:none;border-radius:calc(var(--ss-radius-card) - 10px);outline:2px dashed var(--ss-stitch);outline-offset:-10px;opacity:0.9;}\n"
    },

    "perforated_stamp": {
      "class": "ss-stamp",
      "css": ".ss-stamp{position:relative;background:var(--ss-cream);border-radius:18px;box-shadow:0 14px 30px rgba(58,10,18,0.14);-webkit-mask:radial-gradient(8px at 8px 8px,transparent 7px,#000 7.5px) 0 0/24px 24px;mask:radial-gradient(8px at 8px 8px,transparent 7px,#000 7.5px) 0 0/24px 24px;}\n.ss-stamp::after{content:'';position:absolute;inset:10px;border-radius:12px;outline:2px dashed rgba(58,10,18,0.28);outline-offset:-8px;pointer-events:none;}\n"
    },

    "focus_ring": {
      "class": "ss-focus",
      "css": ".ss-focus:focus-visible{outline:none;box-shadow:var(--ss-focus-ring);}\n"
    }
  },

  "screen_guidelines": {
    "landing_intro": {
      "layout": [
        "Pinned scroll container 560vh (fixed behaviour from reference)",
        "Typed title: 'Secret Santa' then 'judged by a very honest Santa'",
        "Gold progress line (thin) + loader text 'Opening the snow globe…'",
        "Enter CTA: glowing red pill"
      ],
      "cta_button_recipe": {
        "use": "shadcn Button",
        "className": "rounded-full bg-[color:var(--ss-red)] text-[color:var(--ss-cream)] shadow-[0_0_0_1px_rgba(232,182,76,0.25),0_18px_40px_rgba(58,10,18,0.25)] hover:bg-[#B61A34] focus-visible:shadow-[var(--ss-focus-ring)] active:scale-[0.98] transition-colors",
        "micro_interaction": "On hover: subtle glow via box-shadow; on press: scale 0.98; respect prefers-reduced-motion (disable scale).",
        "data_testid": "intro-enter-button"
      },
      "background": {
        "start": "ss-scrapbook-light",
        "end_transition": "At end of intro, fade into ss-velvet-burgundy with a very mild vertical gradient overlay (cream->transparent) limited to top 15-20% only."
      }
    },

    "home": {
      "hero": {
        "background": "ss-velvet-burgundy",
        "card_stack": "Three choice cards in a bento grid; primary card tinted candy red; others cream lace cards.",
        "menu": "Use shadcn NavigationMenu or Sheet for mobile; include 'Santa's list' entry.",
        "data_testids": {
          "judge": "home-judge-my-gift-card",
          "groups": "home-groups-card",
          "wishlist": "home-wishlist-card",
          "santas_list": "nav-santas-list-link"
        }
      },
      "how_it_works": {
        "pattern": "Three perforated postage stamps",
        "use_class": "ss-stamp",
        "stamp_titles": ["Draw names", "Share wishlists", "Get the verdict"],
        "motion": "Stamps lift on hover (translate-y-[-2px]) with shadow change; disable in reduce-motion.",
        "data_testid": "home-how-it-works"
      }
    },

    "groups": {
      "create_join": {
        "background": "ss-velvet-green",
        "form": "Use shadcn Form + Input + Select + Calendar (exchange date).",
        "fields": ["name", "budget", "currency", "exchange date"],
        "data_testids": {
          "create_group": "groups-create-submit-button",
          "join_group": "groups-join-submit-button",
          "invite_code": "groups-invite-code-text",
          "invite_link": "groups-invite-link"
        }
      },
      "stockings_garland_recipe": {
        "garland": {
          "class": "ss-garland",
          "css": ".ss-garland{position:relative;padding-top:18px;}\n.ss-garland::before{content:'';position:absolute;left:0;right:0;top:10px;height:2px;background:linear-gradient(90deg, rgba(232,182,76,0.0), rgba(232,182,76,0.85), rgba(232,182,76,0.0));filter:drop-shadow(0 6px 10px rgba(58,10,18,0.25));}\n"
        },
        "stocking": {
          "class": "ss-stocking",
          "css": ".ss-stocking{position:relative;width:92px;height:120px;border-radius:18px 18px 22px 22px;background:linear-gradient(180deg, rgba(255,255,255,0.06), rgba(0,0,0,0.10)), url('/textures/tartan.png');background-size:cover;box-shadow:0 18px 30px rgba(58,10,18,0.25);transform-origin:top center;}\n.ss-stocking::before{content:'';position:absolute;left:10px;right:10px;top:-10px;height:28px;border-radius:14px;background:var(--ss-cream);box-shadow:0 8px 18px rgba(58,10,18,0.18);outline:2px dashed rgba(58,10,18,0.22);outline-offset:-8px;}\n.ss-stocking::after{content:'';position:absolute;left:50%;top:-18px;width:10px;height:10px;border-radius:999px;background:var(--ss-gold);transform:translateX(-50%);box-shadow:0 10px 18px rgba(58,10,18,0.25);}/* pin */\n",
          "initials": "Place initials on cuff using DM Mono, uppercase, tracking-widest.",
          "motion": "On hover: slight swing rotate(-1.5deg) then back; use framer-motion or CSS keyframes; disable in reduce-motion.",
          "data_testid": "groups-member-stocking"
        }
      },
      "organiser_panel": {
        "components": ["Tabs", "AlertDialog", "Button", "Table"],
        "rules": [
          "Draw locked until everyone took quiz",
          "Missing list with 'Send reminder' buttons",
          "'Draw anyway' is a link that opens confirmation dialog",
          "Invite-by-email list with reminder states",
          "Reset demo button for demo group"
        ],
        "data_testids": {
          "send_reminder": "groups-send-reminder-button",
          "draw_anyway": "groups-draw-anyway-link",
          "reset_demo": "groups-reset-demo-button"
        }
      },
      "draw_screen": {
        "gift_wall": {
          "layout": "Masonry-ish grid (CSS columns or grid with varied spans) of wrapped gifts; tap reveals assignment.",
          "gift_card": {
            "class": "ss-gift",
            "css": ".ss-gift{position:relative;border-radius:18px;overflow:hidden;box-shadow:0 18px 40px rgba(58,10,18,0.22);background:var(--ss-cream);}\n.ss-gift[data-paper='plaid']{background-image:url('/textures/tartan.png');background-size:cover;}\n.ss-gift[data-paper='polka']{background-image:radial-gradient(circle at 12px 12px, rgba(232,182,76,0.55) 0 3px, transparent 3.5px), linear-gradient(180deg, rgba(255,255,255,0.10), rgba(0,0,0,0.10));background-size:24px 24px, auto;}\n.ss-gift[data-paper='candy']{background-image:repeating-linear-gradient(45deg, rgba(196,30,58,0.85) 0 10px, rgba(251,244,234,0.95) 10px 20px);}\n.ss-gift[data-paper='gold']{background-image:linear-gradient(180deg, rgba(232,182,76,0.85), rgba(232,182,76,0.55));}/* keep solid-ish, no dark gradients */\n.ss-gift[data-paper='pink-sparkle']{background-image:linear-gradient(180deg, rgba(244,201,209,0.95), rgba(244,201,209,0.75)), url('/textures/gold-sparkles.svg');background-size:auto, 900px auto;background-blend-mode:normal,screen;}\n.ss-gift[data-paper='green-stars']{background-image:radial-gradient(circle at 10px 10px, rgba(232,182,76,0.55) 0 2px, transparent 2.5px), linear-gradient(180deg, rgba(31,74,51,0.85), rgba(31,74,51,0.65));background-size:22px 22px, auto;}\n",
            "bow": {
              "css": ".ss-gift .ss-bow{position:absolute;inset:0;pointer-events:none;}\n.ss-gift .ss-bow::before{content:'';position:absolute;left:50%;top:0;bottom:0;width:18px;transform:translateX(-50%);background:rgba(232,182,76,0.85);mix-blend-mode:soft-light;}\n.ss-gift .ss-bow::after{content:'';position:absolute;top:50%;left:0;right:0;height:18px;transform:translateY(-50%);background:rgba(232,182,76,0.85);mix-blend-mode:soft-light;}\n.ss-gift .ss-knot{position:absolute;left:50%;top:50%;width:22px;height:22px;border-radius:999px;transform:translate(-50%,-50%);background:var(--ss-gold);box-shadow:0 10px 18px rgba(58,10,18,0.25);}\n"
            },
            "data_testid": "draw-gift-card"
          }
        },
        "reveal_card": {
          "use": "ss-lace-card",
          "good_bad": "GOOD shows wishlist and 'must pick from it'; BAD locks wishlist and shows budget-safe ideas list.",
          "data_testid": "draw-reveal-card"
        }
      }
    },

    "wishlist": {
      "heading": "Dear Santa, here's what I'd love.",
      "components": ["Card", "Input", "Textarea", "Button"],
      "list_item": "Each wish is a lace card row with title + short note; remove uses AlertDialog.",
      "data_testids": {
        "add": "wishlist-add-button",
        "remove": "wishlist-remove-button",
        "title": "wishlist-item-title-input",
        "note": "wishlist-item-note-textarea"
      }
    },

    "quiz": {
      "flow": "6 questions, one at a time; Back button; ornament progress dots; Santa speech bubble reacts.",
      "ornament_dots_recipe": {
        "class": "ss-ornament-dots",
        "css": ".ss-ornament-dots{display:flex;gap:10px;align-items:center;}\n.ss-ornament-dots button{width:12px;height:12px;border-radius:999px;background:rgba(251,244,234,0.35);border:1px solid rgba(232,182,76,0.35);box-shadow:0 6px 14px rgba(58,10,18,0.18);transition:background-color 180ms ease,border-color 180ms ease;}\n.ss-ornament-dots button[data-active='true']{background:var(--ss-gold);border-color:rgba(232,182,76,0.85);}\n",
        "data_testid": "quiz-ornament-progress"
      },
      "speech_bubble_recipe": {
        "class": "ss-speech",
        "css": ".ss-speech{position:relative;background:rgba(251,244,234,0.96);border-radius:18px;padding:12px 14px;box-shadow:0 14px 30px rgba(58,10,18,0.18);border:1px solid rgba(232,182,76,0.25);font-style:italic;}\n.ss-speech::after{content:'';position:absolute;left:18px;bottom:-10px;width:18px;height:18px;background:rgba(251,244,234,0.96);transform:rotate(45deg);border-right:1px solid rgba(232,182,76,0.18);border-bottom:1px solid rgba(232,182,76,0.18);}\n",
        "data_testid": "quiz-santa-speech"
      },
      "result_wax_seal_recipe": {
        "class": "ss-wax-seal",
        "css": ".ss-wax-seal{position:relative;width:160px;height:160px;border-radius:999px;display:grid;place-items:center;color:var(--ss-cream);text-align:center;box-shadow:0 22px 50px rgba(58,10,18,0.28);}\n.ss-wax-seal[data-status='good']{background:radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), transparent 55%), var(--ss-pine);}\n.ss-wax-seal[data-status='bad']{background:radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), transparent 55%), var(--ss-red);}\n.ss-wax-seal::before{content:'';position:absolute;inset:-10px;border-radius:999px;background:radial-gradient(circle at 50% 50%, rgba(232,182,76,0.35), transparent 60%);filter:blur(0.2px);}/* warm halo */\n.ss-wax-seal::after{content:'';position:absolute;inset:10px;border-radius:999px;border:1px dashed rgba(251,244,234,0.45);opacity:0.9;}\n",
        "data_testid": "quiz-result-wax-seal"
      }
    },

    "santas_list": {
      "parchment_scroll_recipe": {
        "class": "ss-scroll",
        "css": ".ss-scroll{position:relative;background:linear-gradient(180deg, rgba(251,244,234,0.98), rgba(244,201,209,0.18));border-radius:22px;padding:22px 18px;box-shadow:0 22px 60px rgba(58,10,18,0.18);border:1px solid rgba(232,182,76,0.22);}\n.ss-scroll::before,.ss-scroll::after{content:'';position:absolute;top:10px;bottom:10px;width:18px;border-radius:999px;background:linear-gradient(180deg, rgba(120,72,34,0.85), rgba(120,72,34,0.55));box-shadow:0 18px 30px rgba(58,10,18,0.22);}\n.ss-scroll::before{left:-10px;}\n.ss-scroll::after{right:-10px;}\n",
        "lists": "Good names, Bad names (with scores), Not-yet-taken",
        "data_testid": "santas-list-scroll"
      }
    },

    "judge_my_gift": {
      "form": {
        "components": ["Textarea", "ToggleGroup (chips)", "Input (file)", "Button"],
        "clue_chips": [
          "Price tag still on",
          "Came in a gift bag",
          "Handwritten note",
          "Smells like a regift",
          "From my wishlist"
        ],
        "data_testids": {
          "textarea": "judge-gift-textarea",
          "chip": "judge-clue-chip",
          "photo": "judge-photo-input",
          "submit": "judge-submit-button"
        }
      },
      "verdict_showcase": {
        "background": "Use /textures/velvet-checker.png behind the verdict card (not full viewport; keep as a framed showcase block).",
        "candy_cane_bar_recipe": {
          "class": "ss-candybar",
          "css": ".ss-candybar{height:14px;border-radius:999px;overflow:hidden;background:rgba(251,244,234,0.35);border:1px solid rgba(232,182,76,0.25);}\n.ss-candybar > div{height:100%;background:repeating-linear-gradient(45deg, rgba(196,30,58,0.95) 0 10px, rgba(251,244,234,0.95) 10px 20px);transition:width 260ms ease;}\n",
          "data_testid": "judge-score-progress"
        },
        "verdict_card": {
          "use": "ss-lace-card",
          "content_rules": [
            "Gift quoted in Fraunces italic",
            "Headline + reasoning",
            "Signature '— Santa' in Pinyon Script"
          ],
          "data_testid": "judge-verdict-card"
        },
        "santa_frame_recipe": {
          "class": "ss-santa-frame",
          "css": ".ss-santa-frame{position:relative;border-radius:26px;padding:14px;background:linear-gradient(180deg, rgba(232,182,76,0.85), rgba(232,182,76,0.55));box-shadow:var(--ss-shadow-glow-gold);}\n.ss-santa-frame .inner{border-radius:20px;overflow:hidden;background-color:var(--ss-burgundy);background-image:url('/textures/velvet-burgundy.png');background-size:420px 420px;}\n.ss-santa-frame img{display:block;width:100%;height:auto;filter:drop-shadow(0 18px 30px rgba(58,10,18,0.35));}\n",
          "speech": "Use ss-speech bubble near frame; short italic reactions by score.",
          "data_testid": "judge-santa-frame"
        },
        "share_png": {
          "requirements": [
            "Generate 1080x1350 PNG via canvas",
            "Try native share sheet; fallback Download image / Copy link",
            "Verdict history list below"
          ],
          "data_testids": {
            "share": "judge-share-button",
            "download": "judge-download-button",
            "copy_link": "judge-copy-link-button",
            "history": "judge-verdict-history"
          }
        }
      }
    },

    "auth": {
      "sign_in": {
        "style": "Simple lace card form: name + email.",
        "data_testids": {
          "name": "auth-name-input",
          "email": "auth-email-input",
          "submit": "auth-submit-button"
        }
      }
    },

    "footer": {
      "content": "Built with Emergent",
      "style": "Small DM Mono label on cream strip with quilt divider above.",
      "data_testid": "global-footer"
    }
  },

  "motion_and_microinteractions": {
    "principles": [
      "No universal transition: only transition-colors, shadow, opacity (avoid transition: all)",
      "Use tactile press feedback on primary actions (scale 0.98) unless prefers-reduced-motion",
      "Entrance: subtle fade+translateY(6px) for cards when they appear",
      "Hover: lift by 2px + shadow swap on desktop only (use @media (hover:hover))"
    ],
    "reduce_motion": {
      "rules": [
        "Wrap animations in @media (prefers-reduced-motion: reduce){...} to disable",
        "Disable video scrubbing easing; keep functional"
      ]
    }
  },

  "accessibility": {
    "requirements": [
      "Keyboard reachable for all interactive elements",
      "Visible focus ring using --ss-focus-ring",
      "Text contrast >= 4.5:1 (cream on burgundy/pine; ink on cream)",
      "Use aria-labels for icon-only buttons",
      "Use semantic headings order (H1 once per screen)"
    ],
    "testing_attributes": {
      "rule": "All interactive and key informational elements MUST include data-testid in kebab-case describing role.",
      "examples": [
        "data-testid=\"groups-create-submit-button\"",
        "data-testid=\"draw-gift-card\"",
        "data-testid=\"judge-verdict-card\""
      ]
    }
  },

  "libraries_optional": {
    "framer_motion": {
      "why": "Stocking swing, card entrance, subtle parallax on scrapbook layers.",
      "install": "npm i framer-motion",
      "usage_note_js": "Use motion.div in .js files; gate animations with useReducedMotion()."
    },
    "canvas_share": {
      "why": "1080x1350 verdict PNG export.",
      "options": [
        "Use native Canvas API (preferred)",
        "Or html-to-image (if needed)"
      ]
    }
  },

  "image_urls": {
    "locked_assets": [
      {
        "category": "character",
        "description": "Santa judge cutout (transparent)",
        "url": "/images/santa-cutout.png"
      }
    ],
    "textures": [
      {
        "category": "background_dark",
        "description": "Velvet burgundy base",
        "url": "/textures/velvet-burgundy.png"
      },
      {
        "category": "background_dark_overlay",
        "description": "Gold sparkles overlay",
        "url": "/textures/gold-sparkles.svg"
      },
      {
        "category": "background_group",
        "description": "Velvet green base",
        "url": "/textures/velvet-green.png"
      },
      {
        "category": "background_light",
        "description": "Bows and candy canes pattern",
        "url": "/textures/bows-and-candy-canes.svg"
      },
      {
        "category": "divider",
        "description": "Cross stitch quilt divider",
        "url": "/textures/cross-stitch-quilt.png"
      },
      {
        "category": "header_band",
        "description": "Fair isle knit band",
        "url": "/textures/fair-isle-knit.png"
      },
      {
        "category": "showcase",
        "description": "Velvet checker showcase",
        "url": "/textures/velvet-checker.png"
      }
    ]
  },

  "instructions_to_main_agent": [
    "Do NOT change palette or fonts; only derive alpha variants.",
    "Implement global tokens in index.css and add component classes under @layer components.",
    "Replace CRA default App.css centering patterns; do not use .App { text-align:center }.",
    "Use shadcn components for inputs/dialogs/menus; avoid raw HTML dropdown/calendar/toast.",
    "Every interactive element and key info block must include data-testid (kebab-case).",
    "Keep gradients mild and limited to decorative overlays (<20% viewport). No dark/saturated gradients.",
    "Implement lace card, stamp, stockings, wax seal, scroll, santa frame, candy-cane bar using the provided CSS recipes.",
    "Respect prefers-reduced-motion across intro scrubbing, hover lifts, swings, and progress animations."
  ],

  "general_ui_ux_design_guidelines_appendix": "<General UI UX Design Guidelines>\n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
