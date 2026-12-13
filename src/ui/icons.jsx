import React from 'react';
import { useDesignTheme } from './ThemeContext.jsx';

import S2Add from '@react-spectrum/s2/icons/Add';
import S2Apps from '@react-spectrum/s2/icons/Apps';
import S2Bell from '@react-spectrum/s2/icons/Bell';
import S2Briefcase from '@react-spectrum/s2/icons/Briefcase';
import S2Calendar from '@react-spectrum/s2/icons/Calendar';
import S2CalendarAdd from '@react-spectrum/s2/icons/CalendarAdd';
import S2Camera from '@react-spectrum/s2/icons/Camera';
import S2CheckBox from '@react-spectrum/s2/icons/CheckBox';
import S2Checkmark from '@react-spectrum/s2/icons/Checkmark';
import S2CheckmarkCircle from '@react-spectrum/s2/icons/CheckmarkCircle';
import S2ChevronLeft from '@react-spectrum/s2/icons/ChevronLeft';
import S2ChevronRight from '@react-spectrum/s2/icons/ChevronRight';
import S2Clock from '@react-spectrum/s2/icons/Clock';
import S2Cloud from '@react-spectrum/s2/icons/Cloud';
import S2CloudStateDisconnected from '@react-spectrum/s2/icons/CloudStateDisconnected';
import S2CloudStateError from '@react-spectrum/s2/icons/CloudStateError';
import S2CloudStateInProgress from '@react-spectrum/s2/icons/CloudStateInProgress';
import S2CloudStateOnline from '@react-spectrum/s2/icons/CloudStateOnline';
import S2CloudStatePending from '@react-spectrum/s2/icons/CloudStatePending';
import S2ColorHarmony from '@react-spectrum/s2/icons/ColorHarmony';
import S2Comment from '@react-spectrum/s2/icons/Comment';
import S2Contrast from '@react-spectrum/s2/icons/Contrast';
import S2Copy from '@react-spectrum/s2/icons/Copy';
import S2Data from '@react-spectrum/s2/icons/Data';
import S2DataSettings from '@react-spectrum/s2/icons/DataSettings';
import S2Delete from '@react-spectrum/s2/icons/Delete';
import S2DevicePhone from '@react-spectrum/s2/icons/DevicePhone';
import S2Download from '@react-spectrum/s2/icons/Download';
import S2Duplicate from '@react-spectrum/s2/icons/Duplicate';
import S2Edit from '@react-spectrum/s2/icons/Edit';
import S2Email from '@react-spectrum/s2/icons/Email';
import S2File from '@react-spectrum/s2/icons/File';
import S2FileConvert from '@react-spectrum/s2/icons/FileConvert';
import S2Files from '@react-spectrum/s2/icons/Files';
import S2FileText from '@react-spectrum/s2/icons/FileText';
import S2Folder from '@react-spectrum/s2/icons/Folder';
import S2GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import S2HeartFilled from '@react-spectrum/s2/icons/HeartFilled';
import S2Home from '@react-spectrum/s2/icons/Home';
import S2Image from '@react-spectrum/s2/icons/Image';
import S2ImageAdd from '@react-spectrum/s2/icons/ImageAdd';
import S2InfoCircle from '@react-spectrum/s2/icons/InfoCircle';
import S2Key from '@react-spectrum/s2/icons/Key';
import S2Link from '@react-spectrum/s2/icons/Link';
import S2ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import S2Lock from '@react-spectrum/s2/icons/Lock';
import S2MagicWand from '@react-spectrum/s2/icons/MagicWand';
import S2MusicNote from '@react-spectrum/s2/icons/MusicNote';
import S2OpenIn from '@react-spectrum/s2/icons/OpenIn';
import S2People from '@react-spectrum/s2/icons/People';
import S2Percentage from '@react-spectrum/s2/icons/Percentage';
import S2PinOn from '@react-spectrum/s2/icons/PinOn';
import S2Print from '@react-spectrum/s2/icons/Print';
import S2Prompt from '@react-spectrum/s2/icons/Prompt';
import S2Prototyping from '@react-spectrum/s2/icons/Prototyping';
import S2Refresh from '@react-spectrum/s2/icons/Refresh';
import S2RocketQuickActions from '@react-spectrum/s2/icons/RocketQuickActions';
import S2Search from '@react-spectrum/s2/icons/Search';
import S2SelectAllItems from '@react-spectrum/s2/icons/SelectAllItems';
import S2Send from '@react-spectrum/s2/icons/Send';
import S2Settings from '@react-spectrum/s2/icons/Settings';
import S2Share from '@react-spectrum/s2/icons/Share';
import S2Star from '@react-spectrum/s2/icons/Star';
import S2StarFilled from '@react-spectrum/s2/icons/StarFilled';
import S2StickyNote from '@react-spectrum/s2/icons/StickyNote';
import S2Tag from '@react-spectrum/s2/icons/Tag';
import S2TextAdd from '@react-spectrum/s2/icons/TextAdd';
import S2Upload from '@react-spectrum/s2/icons/Upload';
import S2UploadToCloud from '@react-spectrum/s2/icons/UploadToCloud';
import S2User from '@react-spectrum/s2/icons/User';
import S2UserAdd from '@react-spectrum/s2/icons/UserAdd';
import S2UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import S2UserGroup from '@react-spectrum/s2/icons/UserGroup';
import S2UserLock from '@react-spectrum/s2/icons/UserLock';
import S2ViewGrid from '@react-spectrum/s2/icons/ViewGrid';
import S2ViewList from '@react-spectrum/s2/icons/ViewList';
import S2Visibility from '@react-spectrum/s2/icons/Visibility';
import S2Wallet from '@react-spectrum/s2/icons/Wallet';

import MuiAdd from '@mui/icons-material/AddRounded';
import MuiApps from '@mui/icons-material/AppsRounded';
import MuiBell from '@mui/icons-material/NotificationsNoneRounded';
import MuiBriefcase from '@mui/icons-material/WorkOutlineRounded';
import MuiCalendar from '@mui/icons-material/CalendarTodayRounded';
import MuiCalendarAdd from '@mui/icons-material/EditCalendarRounded';
import MuiCamera from '@mui/icons-material/PhotoCameraRounded';
import MuiCheckBox from '@mui/icons-material/CheckBoxOutlined';
import MuiCheckmark from '@mui/icons-material/CheckRounded';
import MuiCheckmarkCircle from '@mui/icons-material/CheckCircleOutlineRounded';
import MuiChevronLeft from '@mui/icons-material/ChevronLeftRounded';
import MuiChevronRight from '@mui/icons-material/ChevronRightRounded';
import MuiClock from '@mui/icons-material/AccessTimeRounded';
import MuiCloud from '@mui/icons-material/CloudQueueRounded';
import MuiCloudOff from '@mui/icons-material/CloudOffRounded';
import MuiCloudError from '@mui/icons-material/CloudSyncRounded';
import MuiCloudUpload from '@mui/icons-material/CloudUploadRounded';
import MuiCloudDone from '@mui/icons-material/CloudDoneRounded';
import MuiPalette from '@mui/icons-material/PaletteOutlined';
import MuiComment from '@mui/icons-material/ChatBubbleOutlineRounded';
import MuiContrast from '@mui/icons-material/ContrastRounded';
import MuiCopy from '@mui/icons-material/ContentCopyRounded';
import MuiData from '@mui/icons-material/BarChartRounded';
import MuiDataSettings from '@mui/icons-material/StorageRounded';
import MuiDelete from '@mui/icons-material/DeleteOutlineRounded';
import MuiPhone from '@mui/icons-material/PhoneAndroidRounded';
import MuiDownload from '@mui/icons-material/DownloadRounded';
import MuiDuplicate from '@mui/icons-material/FileCopyOutlined';
import MuiEdit from '@mui/icons-material/EditOutlined';
import MuiEmail from '@mui/icons-material/MailOutlineRounded';
import MuiFile from '@mui/icons-material/ReceiptLongOutlined';
import MuiFileConvert from '@mui/icons-material/SwapHorizRounded';
import MuiFiles from '@mui/icons-material/DescriptionOutlined';
import MuiFileText from '@mui/icons-material/StickyNote2Outlined';
import MuiFolder from '@mui/icons-material/FolderOutlined';
import MuiGlobe from '@mui/icons-material/LanguageRounded';
import MuiHeartFilled from '@mui/icons-material/FavoriteRounded';
import MuiHome from '@mui/icons-material/HomeRounded';
import MuiImage from '@mui/icons-material/ImageOutlined';
import MuiImageAdd from '@mui/icons-material/AddPhotoAlternateOutlined';
import MuiInfo from '@mui/icons-material/InfoOutlined';
import MuiKey from '@mui/icons-material/KeyRounded';
import MuiLink from '@mui/icons-material/LinkRounded';
import MuiListMultiSelect from '@mui/icons-material/ChecklistRounded';
import MuiLock from '@mui/icons-material/LockOutlined';
import MuiMagicWand from '@mui/icons-material/AutoFixHighRounded';
import MuiMusicNote from '@mui/icons-material/MusicNoteRounded';
import MuiOpenIn from '@mui/icons-material/OpenInNewRounded';
import MuiPeople from '@mui/icons-material/PeopleOutlineRounded';
import MuiPercentage from '@mui/icons-material/PercentRounded';
import MuiPin from '@mui/icons-material/PushPinRounded';
import MuiPrint from '@mui/icons-material/PrintOutlined';
import MuiPrompt from '@mui/icons-material/TerminalRounded';
import MuiPrototyping from '@mui/icons-material/ViewCarouselOutlined';
import MuiRefresh from '@mui/icons-material/RefreshRounded';
import MuiRocket from '@mui/icons-material/BoltRounded';
import MuiSearch from '@mui/icons-material/SearchRounded';
import MuiSelectAll from '@mui/icons-material/SelectAllRounded';
import MuiSend from '@mui/icons-material/SendRounded';
import MuiSettings from '@mui/icons-material/SettingsOutlined';
import MuiShare from '@mui/icons-material/ShareOutlined';
import MuiStar from '@mui/icons-material/StarBorderRounded';
import MuiStarFilled from '@mui/icons-material/StarRounded';
import MuiStickyNote from '@mui/icons-material/NoteOutlined';
import MuiTag from '@mui/icons-material/LocalOfferOutlined';
import MuiTextAdd from '@mui/icons-material/NoteAddOutlined';
import MuiUpload from '@mui/icons-material/UploadRounded';
import MuiUploadToCloud from '@mui/icons-material/CloudUploadOutlined';
import MuiUser from '@mui/icons-material/PersonOutlineRounded';
import MuiUserAdd from '@mui/icons-material/PersonAddAltRounded';
import MuiUserAvatar from '@mui/icons-material/AccountCircleOutlined';
import MuiUserGroup from '@mui/icons-material/GroupsOutlined';
import MuiUserLock from '@mui/icons-material/AdminPanelSettingsOutlined';
import MuiViewGrid from '@mui/icons-material/GridViewRounded';
import MuiViewList from '@mui/icons-material/ViewListRounded';
import MuiVisibility from '@mui/icons-material/VisibilityOutlined';
import MuiWallet from '@mui/icons-material/AccountBalanceWalletOutlined';

import {
  AddRegular,
  AlertRegular,
  AppFolderRegular,
  AppsRegular,
  ArrowClockwiseRegular,
  ArrowDownloadRegular,
  ArrowSwapRegular,
  ArrowUploadRegular,
  BriefcaseRegular,
  CalendarAddRegular,
  CalendarRegular,
  CameraRegular,
  CheckboxCheckedRegular,
  CheckmarkCircleRegular,
  CheckmarkRegular,
  ChevronLeftRegular,
  ChevronRightRegular,
  ClockRegular,
  CloudArrowUpRegular,
  CloudCheckmarkRegular,
  CloudDismissRegular,
  CloudErrorRegular,
  CloudRegular,
  CloudSyncRegular,
  ColorRegular,
  CommentRegular,
  CopyRegular,
  DarkThemeRegular,
  DataBarVerticalRegular,
  DatabaseRegular,
  DeleteRegular,
  DocumentAddRegular,
  DocumentCopyRegular,
  DocumentMultipleRegular,
  DocumentTextRegular,
  EditRegular,
  EyeRegular,
  FlashRegular,
  FolderRegular,
  GlobeRegular,
  GridRegular,
  HeartFilled as FluentHeartFilled,
  HomeRegular,
  ImageAddRegular,
  ImageRegular,
  InfoRegular,
  KeyRegular,
  LinkRegular,
  LockClosedRegular,
  MailRegular,
  MusicNote2Regular,
  NoteRegular,
  OpenRegular,
  PeopleRegular,
  PeopleTeamRegular,
  PersonAddRegular,
  PersonCircleRegular,
  PersonRegular,
  PhoneRegular,
  PinRegular,
  PrintRegular,
  ReceiptMoneyRegular,
  ReceiptRegular,
  SearchRegular,
  SelectAllOnRegular,
  SendRegular,
  SettingsRegular,
  ShareRegular,
  ShieldLockRegular,
  StarFilled as FluentStarFilled,
  StarRegular,
  TagRegular,
  TaskListSquareLtrRegular,
  TextBulletListLtrRegular,
  WalletRegular,
  WandRegular,
  WindowConsoleRegular
} from '@fluentui/react-icons';

const SIZE_MAP = {
  XXS: 12,
  XS: 14,
  S: 16,
  M: 18,
  L: 22,
  XL: 28,
  XXL: 36
};

function createThemedIcon(S2Comp, MuiComp, FluentComp) {
  function ThemedIcon({ size, styles, UNSAFE_style, UNSAFE_className, className, style, ...rest }) {
    const { uiTheme } = useDesignTheme();

    if (uiTheme === 'stock') {
      return (
        <S2Comp
          size={size}
          styles={styles}
          UNSAFE_style={UNSAFE_style}
          UNSAFE_className={[UNSAFE_className, className].filter(Boolean).join(' ') || undefined}
          {...rest}
        />
      );
    }

    const px = typeof size === 'number' ? size : SIZE_MAP[size] || 18;
    const mergedClass = [styles, UNSAFE_className, className].filter(Boolean).join(' ') || undefined;
    const mergedStyle = {
      width: UNSAFE_style?.width ?? px,
      height: UNSAFE_style?.height ?? px,
      fontSize: px,
      flexShrink: 0,
      display: 'inline-block',
      verticalAlign: 'middle',
      ...style,
      ...UNSAFE_style
    };

    if (uiTheme === 'material') {
      return <MuiComp className={mergedClass} style={mergedStyle} aria-hidden={!rest['aria-label']} {...rest} />;
    }

    return <FluentComp className={mergedClass} style={mergedStyle} aria-hidden={!rest['aria-label']} {...rest} />;
  }

  ThemedIcon.displayName = `Themed(${S2Comp.displayName || S2Comp.name || 'Icon'})`;
  return ThemedIcon;
}

export const Add = createThemedIcon(S2Add, MuiAdd, AddRegular);
export const Apps = createThemedIcon(S2Apps, MuiApps, AppsRegular);
export const Bell = createThemedIcon(S2Bell, MuiBell, AlertRegular);
export const Briefcase = createThemedIcon(S2Briefcase, MuiBriefcase, BriefcaseRegular);
export const Calendar = createThemedIcon(S2Calendar, MuiCalendar, CalendarRegular);
export const CalendarAdd = createThemedIcon(S2CalendarAdd, MuiCalendarAdd, CalendarAddRegular);
export const Camera = createThemedIcon(S2Camera, MuiCamera, CameraRegular);
export const CheckBox = createThemedIcon(S2CheckBox, MuiCheckBox, CheckboxCheckedRegular);
export const Checkmark = createThemedIcon(S2Checkmark, MuiCheckmark, CheckmarkRegular);
export const CheckmarkCircle = createThemedIcon(S2CheckmarkCircle, MuiCheckmarkCircle, CheckmarkCircleRegular);
export const ChevronLeft = createThemedIcon(S2ChevronLeft, MuiChevronLeft, ChevronLeftRegular);
export const ChevronRight = createThemedIcon(S2ChevronRight, MuiChevronRight, ChevronRightRegular);
export const Clock = createThemedIcon(S2Clock, MuiClock, ClockRegular);
export const Cloud = createThemedIcon(S2Cloud, MuiCloud, CloudRegular);
export const CloudStateDisconnected = createThemedIcon(S2CloudStateDisconnected, MuiCloudOff, CloudDismissRegular);
export const CloudStateError = createThemedIcon(S2CloudStateError, MuiCloudError, CloudErrorRegular);
export const CloudStateInProgress = createThemedIcon(S2CloudStateInProgress, MuiCloudUpload, CloudSyncRegular);
export const CloudStateOnline = createThemedIcon(S2CloudStateOnline, MuiCloudDone, CloudCheckmarkRegular);
export const CloudStatePending = createThemedIcon(S2CloudStatePending, MuiCloud, CloudSyncRegular);
export const ColorHarmony = createThemedIcon(S2ColorHarmony, MuiPalette, ColorRegular);
export const Comment = createThemedIcon(S2Comment, MuiComment, CommentRegular);
export const Contrast = createThemedIcon(S2Contrast, MuiContrast, DarkThemeRegular);
export const Copy = createThemedIcon(S2Copy, MuiCopy, CopyRegular);
export const Data = createThemedIcon(S2Data, MuiData, DataBarVerticalRegular);
export const DataSettings = createThemedIcon(S2DataSettings, MuiDataSettings, DatabaseRegular);
export const Delete = createThemedIcon(S2Delete, MuiDelete, DeleteRegular);
export const DevicePhone = createThemedIcon(S2DevicePhone, MuiPhone, PhoneRegular);
export const Download = createThemedIcon(S2Download, MuiDownload, ArrowDownloadRegular);
export const Duplicate = createThemedIcon(S2Duplicate, MuiDuplicate, DocumentCopyRegular);
export const Edit = createThemedIcon(S2Edit, MuiEdit, EditRegular);
export const Email = createThemedIcon(S2Email, MuiEmail, MailRegular);
export const File = createThemedIcon(S2File, MuiFile, ReceiptRegular);
export const FileConvert = createThemedIcon(S2FileConvert, MuiFileConvert, ArrowSwapRegular);
export const Files = createThemedIcon(S2Files, MuiFiles, DocumentMultipleRegular);
export const FileText = createThemedIcon(S2FileText, MuiFileText, DocumentTextRegular);
export const Folder = createThemedIcon(S2Folder, MuiFolder, FolderRegular);
export const GlobeGrid = createThemedIcon(S2GlobeGrid, MuiGlobe, GlobeRegular);
export const HeartFilled = createThemedIcon(S2HeartFilled, MuiHeartFilled, FluentHeartFilled);
export const Home = createThemedIcon(S2Home, MuiHome, HomeRegular);
export const Image = createThemedIcon(S2Image, MuiImage, ImageRegular);
export const ImageAdd = createThemedIcon(S2ImageAdd, MuiImageAdd, ImageAddRegular);
export const InfoCircle = createThemedIcon(S2InfoCircle, MuiInfo, InfoRegular);
export const Key = createThemedIcon(S2Key, MuiKey, KeyRegular);
export const Link = createThemedIcon(S2Link, MuiLink, LinkRegular);
export const ListMultiSelect = createThemedIcon(S2ListMultiSelect, MuiListMultiSelect, TaskListSquareLtrRegular);
export const Lock = createThemedIcon(S2Lock, MuiLock, LockClosedRegular);
export const MagicWand = createThemedIcon(S2MagicWand, MuiMagicWand, WandRegular);
export const MusicNote = createThemedIcon(S2MusicNote, MuiMusicNote, MusicNote2Regular);
export const OpenIn = createThemedIcon(S2OpenIn, MuiOpenIn, OpenRegular);
export const People = createThemedIcon(S2People, MuiPeople, PeopleRegular);
export const Percentage = createThemedIcon(S2Percentage, MuiPercentage, ReceiptMoneyRegular);
export const PinOn = createThemedIcon(S2PinOn, MuiPin, PinRegular);
export const Print = createThemedIcon(S2Print, MuiPrint, PrintRegular);
export const Prompt = createThemedIcon(S2Prompt, MuiPrompt, WindowConsoleRegular);
export const Prototyping = createThemedIcon(S2Prototyping, MuiPrototyping, AppFolderRegular);
export const Refresh = createThemedIcon(S2Refresh, MuiRefresh, ArrowClockwiseRegular);
export const RocketQuickActions = createThemedIcon(S2RocketQuickActions, MuiRocket, FlashRegular);
export const Search = createThemedIcon(S2Search, MuiSearch, SearchRegular);
export const SelectAllItems = createThemedIcon(S2SelectAllItems, MuiSelectAll, SelectAllOnRegular);
export const Send = createThemedIcon(S2Send, MuiSend, SendRegular);
export const Settings = createThemedIcon(S2Settings, MuiSettings, SettingsRegular);
export const Share = createThemedIcon(S2Share, MuiShare, ShareRegular);
export const Star = createThemedIcon(S2Star, MuiStar, StarRegular);
export const StarFilled = createThemedIcon(S2StarFilled, MuiStarFilled, FluentStarFilled);
export const StickyNote = createThemedIcon(S2StickyNote, MuiStickyNote, NoteRegular);
export const Tag = createThemedIcon(S2Tag, MuiTag, TagRegular);
export const TextAdd = createThemedIcon(S2TextAdd, MuiTextAdd, DocumentAddRegular);
export const Upload = createThemedIcon(S2Upload, MuiUpload, ArrowUploadRegular);
export const UploadToCloud = createThemedIcon(S2UploadToCloud, MuiUploadToCloud, CloudArrowUpRegular);
export const User = createThemedIcon(S2User, MuiUser, PersonRegular);
export const UserAdd = createThemedIcon(S2UserAdd, MuiUserAdd, PersonAddRegular);
export const UserAvatar = createThemedIcon(S2UserAvatar, MuiUserAvatar, PersonCircleRegular);
export const UserGroup = createThemedIcon(S2UserGroup, MuiUserGroup, PeopleTeamRegular);
export const UserLock = createThemedIcon(S2UserLock, MuiUserLock, ShieldLockRegular);
export const ViewGrid = createThemedIcon(S2ViewGrid, MuiViewGrid, GridRegular);
export const ViewList = createThemedIcon(S2ViewList, MuiViewList, TextBulletListLtrRegular);
export const Visibility = createThemedIcon(S2Visibility, MuiVisibility, EyeRegular);
export const Wallet = createThemedIcon(S2Wallet, MuiWallet, WalletRegular);
